import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';

/** 应用数据根目录：~/Library/Application Support/desktop-pet-nutrition (mac) 或对应平台目录 */
export function getUserDataDir(): string {
  return app.getPath('userData');
}

/** 数据库文件路径 */
export function getDbPath(): string {
  return path.join(getUserDataDir(), 'app.db');
}

/** 用户可导入宠物的目录：~/<userData>/pets */
export function getUserPetsDir(): string {
  const dir = path.join(getUserDataDir(), 'pets');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** 应用内置的宠物素材目录（随应用一起分发的默认宠物，如迁移过来的 nika） */
export function getBuiltinPetsDir(): string {
  // 开发模式下位于项目根目录 pets/，打包后位于资源目录
  if (!app.isPackaged) {
    return path.join(app.getAppPath(), 'pets');
  }
  return path.join(process.resourcesPath, 'pets');
}

export function ensureDir(p: string) {
  fs.mkdirSync(p, { recursive: true });
}
