/**
 * 宠物导入服务（Pet Package Runtime 的"导入"环节）
 *
 * 支持三种来源素材：
 *  1. 标准素材文件夹（含 pet.json）：直接读取 manifest 使用；
 *  2. 裸素材文件夹（只有一张 spritesheet 图片，没有 pet.json，常见于从其他桌宠工具/社区直接扒下来的素材）：
 *     通过读取图片像素尺寸，按照"常见正方形帧边长"的公约数进行网格自动推断，
 *     生成一份兜底的 pet.json 并回写到宠物文件夹，方便下次直接识别，也方便用户在应用内手动微调。
 *  3. .zip 压缩包（社区分发的标准形态）：先解压到临时目录，自动定位真正的素材根目录
 *     （兼容 GitHub "仓库名-main.zip" 这种在压缩包内多套一层文件夹的情况），再走文件夹导入流程。
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import AdmZip from 'adm-zip';
import type { PetManifest, PetAnimationClip, PetPackageValidationResult } from '@shared/pet';

const SUPPORTED_IMAGE_EXT = ['.webp', '.png', '.gif', '.jpg', '.jpeg'];

/** 常见的正方形帧边长候选（社区素材大多数落在这几个尺寸） */
const COMMON_FRAME_SIZES = [32, 48, 64, 96, 128, 192, 256, 320, 384];

function readPngOrWebpSize(filePath: string): { width: number; height: number } | null {
  const buffer = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();

  try {
    if (ext === '.png') {
      // PNG: 宽高在字节 16-24 (big endian, IHDR chunk)
      if (buffer.length < 24) return null;
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      return { width, height };
    }

    if (ext === '.webp') {
      // WebP RIFF 容器：VP8 / VP8L / VP8X 三种子格式，尺寸解析方式不同
      const riffHeader = buffer.toString('ascii', 0, 4);
      if (riffHeader !== 'RIFF') return null;
      const webpTag = buffer.toString('ascii', 8, 12);
      if (webpTag !== 'WEBP') return null;

      const chunkTag = buffer.toString('ascii', 12, 16);
      if (chunkTag === 'VP8X') {
        // VP8X: width/height 是 24bit，存储时减1
        const width = (buffer.readUIntLE(24, 3) + 1);
        const height = (buffer.readUIntLE(27, 3) + 1);
        return { width, height };
      }
      if (chunkTag === 'VP8 ') {
        // 简单有损格式：宽高在第26-29字节（14bit，含缩放位需mask）
        const width = buffer.readUInt16LE(26) & 0x3fff;
        const height = buffer.readUInt16LE(28) & 0x3fff;
        return { width, height };
      }
      if (chunkTag === 'VP8L') {
        // 无损格式：第21字节起，14bit宽 + 14bit高，小端打包
        const b0 = buffer[21];
        const b1 = buffer[22];
        const b2 = buffer[23];
        const b3 = buffer[24];
        const width = 1 + (((b1 & 0x3f) << 8) | b0);
        const height = 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
        return { width, height };
      }
      return null;
    }

    if (ext === '.gif') {
      // GIF: 宽高在字节 6-10 (little endian)
      if (buffer.length < 10) return null;
      const width = buffer.readUInt16LE(6);
      const height = buffer.readUInt16LE(8);
      return { width, height };
    }

    if (ext === '.jpg' || ext === '.jpeg') {
      // JPEG 需要扫描 SOF marker，简化实现：遍历段
      let offset = 2;
      while (offset < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        if (marker === 0xc0 || marker === 0xc2) {
          const height = buffer.readUInt16BE(offset + 5);
          const width = buffer.readUInt16BE(offset + 7);
          return { width, height };
        }
        const segLength = buffer.readUInt16BE(offset + 2);
        offset += 2 + segLength;
      }
      return null;
    }
  } catch {
    return null;
  }

  return null;
}

/** 寻找能同时整除宽高的最佳"正方形帧边长"，优先匹配常见尺寸 */
function inferFrameSize(width: number, height: number): number {
  const candidates = COMMON_FRAME_SIZES.filter((size) => width % size === 0 && height % size === 0);
  if (candidates.length > 0) {
    // 优先选择使得列数在 4-10 之间的尺寸（更符合常见动作帧数排布）
    const withColCount = candidates.map((size) => ({ size, cols: width / size }));
    const preferred = withColCount.find((c) => c.cols >= 4 && c.cols <= 10);
    return (preferred ?? withColCount[withColCount.length - 1]).size;
  }

  // 兜底：取宽高的最大公约数作为帧边长（保证网格对齐，即使不是"标准"尺寸）
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const g = gcd(width, height);
  return g > 0 ? g : Math.min(width, height);
}

/**
 * 为一张没有 manifest 的裸 spritesheet 生成兜底配置。
 * 策略：按推断出的帧边长切网格，第一行作为 idle，若有更多行依次映射为 walk/happy/sad/eat/wave...
 */
function buildFallbackManifest(
  folderId: string,
  imageFileName: string,
  width: number,
  height: number
): PetManifest {
  const frameSize = inferFrameSize(width, height);
  const cols = Math.max(1, Math.floor(width / frameSize));
  const rows = Math.max(1, Math.floor(height / frameSize));

  const actionOrder: Array<keyof PetManifest['animations']> = [
    'idle',
    'walk',
    'run',
    'happy',
    'wave',
    'eat',
    'sad',
    'sleepy',
    'special',
  ];

  const animations: PetManifest['animations'] = {};
  for (let row = 0; row < rows; row++) {
    const actionKey = actionOrder[row] ?? 'special';
    // 避免同一个动作被后面的行覆盖（special 之后的行都归为 special 的补充，取第一次出现的）
    if (animations[actionKey]) continue;
    const clip: PetAnimationClip = {
      row,
      frameWidth: frameSize,
      frameHeight: frameSize,
      frameCount: cols,
      startCol: 0,
      frameDurationMs: actionKey === 'idle' ? 400 : 150,
      loop: true,
    };
    animations[actionKey] = clip;
  }

  return {
    id: folderId,
    displayName: folderId,
    description: '由系统根据雪碧图尺寸自动推断生成的配置，建议在宠物编辑器中确认/微调各动作帧范围',
    spritesheetPath: imageFileName,
    spritesheetWidth: width,
    spritesheetHeight: height,
    animations,
    source: 'auto-inferred',
  };
}

export interface ImportPetResult {
  folderId: string;
  folderPath: string;
  manifest: PetManifest;
}

/**
 * 对一个候选的"宠物包根目录"做 pet package 标准规范校验。
 * 只做诊断，不抛异常——调用方可以根据 issues 决定是继续兜底导入还是中止并提示用户。
 */
export function validatePetPackage(folder: string): PetPackageValidationResult {
  const issues: PetPackageValidationResult['issues'] = [];

  if (!fs.existsSync(folder) || !fs.statSync(folder).isDirectory()) {
    return { valid: false, issues: [{ level: 'error', message: '路径不是有效的文件夹' }] };
  }

  const files = fs.readdirSync(folder);
  const manifestFile = files.find((f) => f.toLowerCase() === 'pet.json');
  const imageFile = files.find((f) => SUPPORTED_IMAGE_EXT.includes(path.extname(f).toLowerCase()));

  if (!imageFile) {
    issues.push({ level: 'error', message: `未找到支持的雪碧图文件（支持 ${SUPPORTED_IMAGE_EXT.join('/')}）` });
  }

  if (!manifestFile) {
    issues.push({ level: 'warning', message: '缺少 pet.json，将根据图片尺寸自动推断动作网格（建议后续手动补全 pet.json 以获得更精确的动画）' });
  } else {
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(folder, manifestFile), 'utf-8')) as Partial<PetManifest>;
      if (!parsed.id) issues.push({ level: 'warning', message: 'pet.json 缺少 id 字段，将使用文件夹名代替' });
      if (!parsed.displayName) issues.push({ level: 'warning', message: 'pet.json 缺少 displayName 字段，将使用 id 代替' });
      if (!parsed.spritesheetPath) {
        issues.push({ level: 'warning', message: 'pet.json 缺少 spritesheetPath 字段，将自动指向文件夹内检测到的第一张图片' });
      } else if (imageFile && !fs.existsSync(path.join(folder, parsed.spritesheetPath))) {
        issues.push({ level: 'error', message: `pet.json 中 spritesheetPath 指向的文件 "${parsed.spritesheetPath}" 在文件夹中不存在` });
      }
      if (!parsed.animations || Object.keys(parsed.animations).length === 0) {
        issues.push({ level: 'warning', message: 'pet.json 未提供 animations 配置（至少应包含 idle），将自动推断兜底动画网格' });
      } else if (!parsed.animations.idle) {
        issues.push({ level: 'warning', message: 'animations 中未提供 idle 动作，渲染时会退化使用第一个可用动作' });
      }
    } catch {
      issues.push({ level: 'error', message: 'pet.json 不是合法的 JSON 文件' });
    }
  }

  const hasError = issues.some((i) => i.level === 'error');
  return { valid: !hasError, issues };
}

/**
 * 在一个目录树中递归寻找"宠物包真正的根目录"：
 * 即包含 pet.json 或至少一张受支持图片的最浅层目录。
 * 用于兼容 zip 包内多套一层文件夹（如 GitHub 下载的 "仓库名-main.zip"）的情况。
 */
function findPetPackageRoot(startDir: string): string | null {
  const queue = [startDir];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const dir = queue.shift()!;
    if (visited.has(dir)) continue;
    visited.add(dir);

    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }

    const hasManifest = entries.some((e) => e.isFile() && e.name.toLowerCase() === 'pet.json');
    const hasImage = entries.some((e) => e.isFile() && SUPPORTED_IMAGE_EXT.includes(path.extname(e.name).toLowerCase()));
    if (hasManifest || hasImage) {
      return dir;
    }

    for (const entry of entries) {
      // 跳过常见的无关目录，避免在大型仓库 zip 里做无意义的深度遍历
      if (entry.isDirectory() && !['.git', '__MACOSX', 'node_modules'].includes(entry.name)) {
        queue.push(path.join(dir, entry.name));
      }
    }
  }

  return null;
}

/**
 * 从一个 .zip 压缩包导入宠物：解压到系统临时目录，自动定位素材根目录，
 * 再复用文件夹导入逻辑完成拷贝与 manifest 生成。
 */
export function importPetFromZip(zipFilePath: string, targetPetsDir: string): ImportPetResult {
  if (!fs.existsSync(zipFilePath) || path.extname(zipFilePath).toLowerCase() !== '.zip') {
    throw new Error('所选文件不是有效的 .zip 压缩包');
  }

  const extractDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pet-import-'));
  try {
    const zip = new AdmZip(zipFilePath);
    zip.extractAllTo(extractDir, true);

    const root = findPetPackageRoot(extractDir);
    if (!root) {
      throw new Error('压缩包中未找到 pet.json 或任何受支持的雪碧图文件，请确认这是一个有效的宠物素材包');
    }

    return importPetFromFolder(root, targetPetsDir);
  } finally {
    // 导入流程内部已经把最终文件拷贝进了目标宠物目录，临时解压目录可以立即清理
    fs.rmSync(extractDir, { recursive: true, force: true });
  }
}

/**
 * 从一个源文件夹（可能含 pet.json + 图片，也可能只有一张裸图片）导入宠物，
 * 拷贝到应用的宠物目录下并返回最终的 manifest。
 */
export function importPetFromFolder(sourceFolder: string, targetPetsDir: string): ImportPetResult {
  if (!fs.existsSync(sourceFolder) || !fs.statSync(sourceFolder).isDirectory()) {
    throw new Error('所选路径不是有效的文件夹');
  }

  const files = fs.readdirSync(sourceFolder);
  const manifestFile = files.find((f) => f.toLowerCase() === 'pet.json');
  const imageFile = files.find((f) => SUPPORTED_IMAGE_EXT.includes(path.extname(f).toLowerCase()));

  if (!imageFile) {
    throw new Error('文件夹中未找到支持的图片文件（webp/png/gif/jpg）');
  }

  let manifest: PetManifest;
  let folderId: string;

  if (manifestFile) {
    const raw = fs.readFileSync(path.join(sourceFolder, manifestFile), 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PetManifest>;
    folderId = sanitizeFolderId(parsed.id || path.basename(sourceFolder));

    if (parsed.animations && Object.keys(parsed.animations).length > 0) {
      manifest = {
        id: folderId,
        displayName: parsed.displayName || folderId,
        description: parsed.description,
        spritesheetPath: parsed.spritesheetPath || imageFile,
        spritesheetWidth: parsed.spritesheetWidth,
        spritesheetHeight: parsed.spritesheetHeight,
        animations: parsed.animations,
        author: parsed.author,
        source: parsed.source,
        staticOnly: parsed.staticOnly,
      };
    } else {
      // 有 pet.json 但没有帧动画配置（比如 CatDesk 现有格式：仅 id/displayName/description/spritesheetPath）
      // 走自动推断补全动画配置，同时保留原有的展示信息
      const size = readPngOrWebpSize(path.join(sourceFolder, imageFile));
      const inferred = size
        ? buildFallbackManifest(folderId, imageFile, size.width, size.height)
        : buildStaticOnlyManifest(folderId, imageFile);
      manifest = {
        ...inferred,
        displayName: parsed.displayName || inferred.displayName,
        description: parsed.description || inferred.description,
      };
    }
  } else {
    folderId = sanitizeFolderId(path.basename(sourceFolder) || randomUUID());
    const size = readPngOrWebpSize(path.join(sourceFolder, imageFile));
    manifest = size
      ? buildFallbackManifest(folderId, imageFile, size.width, size.height)
      : buildStaticOnlyManifest(folderId, imageFile);
  }

  // 拷贝到目标目录，若已存在同名文件夹则加后缀
  let targetFolderId = folderId;
  let targetPath = path.join(targetPetsDir, targetFolderId);
  let suffix = 1;
  while (fs.existsSync(targetPath)) {
    targetFolderId = `${folderId}-${suffix}`;
    targetPath = path.join(targetPetsDir, targetFolderId);
    suffix++;
  }
  manifest.id = targetFolderId;

  fs.mkdirSync(targetPath, { recursive: true });
  fs.copyFileSync(path.join(sourceFolder, imageFile), path.join(targetPath, manifest.spritesheetPath));
  fs.writeFileSync(path.join(targetPath, 'pet.json'), JSON.stringify(manifest, null, 2), 'utf-8');

  return { folderId: targetFolderId, folderPath: targetPath, manifest };
}

function buildStaticOnlyManifest(folderId: string, imageFileName: string): PetManifest {
  return {
    id: folderId,
    displayName: folderId,
    description: '静态宠物形象（无法解析图片尺寸，作为单帧展示）',
    spritesheetPath: imageFileName,
    animations: {
      idle: {
        frameWidth: 0,
        frameHeight: 0,
        frameCount: 1,
        frameDurationMs: 1000,
        loop: false,
      },
    },
    staticOnly: true,
  };
}

function sanitizeFolderId(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || randomUUID().slice(0, 8);
}

/** 扫描一个目录下所有的宠物文件夹（每个子目录代表一个宠物），批量识别/兜底生成 manifest */
export function scanPetsDirectory(dir: string): ImportPetResult[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory());
  const results: ImportPetResult[] = [];

  for (const entry of entries) {
    const folderPath = path.join(dir, entry.name);
    try {
      const files = fs.readdirSync(folderPath);
      const manifestFile = files.find((f) => f.toLowerCase() === 'pet.json');
      const imageFile = files.find((f) => SUPPORTED_IMAGE_EXT.includes(path.extname(f).toLowerCase()));
      if (!imageFile) continue;

      if (manifestFile) {
        const raw = fs.readFileSync(path.join(folderPath, manifestFile), 'utf-8');
        const parsed = JSON.parse(raw) as Partial<PetManifest>;

        if (parsed.animations && Object.keys(parsed.animations).length > 0) {
          results.push({
            folderId: entry.name,
            folderPath,
            manifest: {
              id: entry.name,
              displayName: parsed.displayName || entry.name,
              description: parsed.description,
              spritesheetPath: parsed.spritesheetPath || imageFile,
              spritesheetWidth: parsed.spritesheetWidth,
              spritesheetHeight: parsed.spritesheetHeight,
              animations: parsed.animations,
              author: parsed.author,
              source: parsed.source,
              staticOnly: parsed.staticOnly,
            },
          });
          continue;
        }

        // 没有帧动画信息，自动推断并回写，方便下次直接使用
        const size = readPngOrWebpSize(path.join(folderPath, imageFile));
        const inferred = size
          ? buildFallbackManifest(entry.name, imageFile, size.width, size.height)
          : buildStaticOnlyManifest(entry.name, imageFile);
        const manifest: PetManifest = {
          ...inferred,
          displayName: parsed.displayName || inferred.displayName,
          description: parsed.description || inferred.description,
        };
        fs.writeFileSync(path.join(folderPath, 'pet.json'), JSON.stringify(manifest, null, 2), 'utf-8');
        results.push({ folderId: entry.name, folderPath, manifest });
      } else {
        const size = readPngOrWebpSize(path.join(folderPath, imageFile));
        const manifest = size
          ? buildFallbackManifest(entry.name, imageFile, size.width, size.height)
          : buildStaticOnlyManifest(entry.name, imageFile);
        fs.writeFileSync(path.join(folderPath, 'pet.json'), JSON.stringify(manifest, null, 2), 'utf-8');
        results.push({ folderId: entry.name, folderPath, manifest });
      }
    } catch (err) {
      console.error(`扫描宠物文件夹失败: ${folderPath}`, err);
    }
  }

  return results;
}
