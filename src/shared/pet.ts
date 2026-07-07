/**
 * 宠物素材格式定义
 *
 * 兼容社区常见的 "spritesheet + 描述文件" 玩法（类似 vscode-pets 等编辑器桌宠插件的素材生态）：
 * 每个宠物是一个文件夹，包含：
 *   - pet.json           元信息 + 动画帧配置（本应用的标准描述格式）
 *   - spritesheet.webp/png/gif  一张雪碧图，包含若干"动作行"，每行是一组连续帧
 *
 * 由于社区素材的网格大小、每行帧数并不统一（不同作者切图习惯不同），
 * 因此帧信息以"自描述"的方式写在 pet.json 里，而不是靠像素猜测，
 * 这样只要用户按照下面的 schema 提供/补全一份 pet.json，就可以直接把任意 spritesheet 接入本应用。
 *
 * 兼容性设计：
 *  - 如果导入的文件夹里 没有 pet.json（比如直接从别的桌宠工具拷贝过来的裸素材），
 *    应用会尝试用图片尺寸做"网格自动推断"（假定正方形帧、按公约数拆分网格），生成一份兜底配置，
 *    用户可以在应用内的宠物编辑器里再调整每个动作对应的行/帧范围。
 */

/** 宠物在应用中可以表达的标准动作/情绪类型 */
export type PetAction =
  | 'idle' // 待机
  | 'walk' // 走动
  | 'run' // 奔跑
  | 'happy' // 开心（达标/表现良好）
  | 'sad' // 沮丧（不足/超标警告）
  | 'sick' // 生病（长期严重超标）
  | 'eat' // 进食动画（记录一餐后播放）
  | 'sleepy' // 疲惫
  | 'wave' // 打招呼
  | 'special'; // 特殊/彩蛋动作（如角色必杀技、变身）

export const PET_ACTION_LABELS: Record<PetAction, string> = {
  idle: '待机',
  walk: '走动',
  run: '奔跑',
  happy: '开心',
  sad: '沮丧',
  sick: '生病',
  eat: '进食',
  sleepy: '疲惫',
  wave: '打招呼',
  special: '特殊动作',
};

/** 一个动作对应 spritesheet 中的一组帧 */
export interface PetAnimationClip {
  /** 该动作在 spritesheet 中的行号（从0开始），若帧使用自由坐标列表则可忽略 */
  row?: number;
  /** 每帧的像素宽度 */
  frameWidth: number;
  /** 每帧的像素高度 */
  frameHeight: number;
  /** 该动作包含的帧数 */
  frameCount: number;
  /** 起始列（从0开始），默认0 */
  startCol?: number;
  /** 每帧播放间隔（毫秒） */
  frameDurationMs: number;
  /** 是否循环播放 */
  loop: boolean;
  /**
   * 可选：显式指定每一帧在雪碧图中的像素坐标 [x, y]，
   * 用于网格不规则、无法用 row/col 简单描述的素材。
   * 若提供该字段，将优先于 row/startCol 推断逻辑。
   */
  frames?: Array<{ x: number; y: number }>;
}

export interface PetManifest {
  id: string;
  displayName: string;
  description?: string;
  /** 相对于宠物文件夹的雪碧图路径 */
  spritesheetPath: string;
  /** 雪碧图总宽高（像素），用于渲染时的边界校验，可选 */
  spritesheetWidth?: number;
  spritesheetHeight?: number;
  /** 各动作到雪碧图帧的映射；至少应提供 idle */
  animations: Partial<Record<PetAction, PetAnimationClip>>;
  /** 素材来源/作者信息（可选，便于注明社区素材出处） */
  author?: string;
  source?: string;
  /** 兼容原始社区字段：有些素材包只给了整图静态展示，没有帧动画 */
  staticOnly?: boolean;
}

/** 宠物在数据库中的运行时状态记录 */
export interface PetState {
  id: string;
  petFolderId: string;
  nickname: string;
  /** 心情值 0-100 */
  mood: number;
  /** 健康值 0-100 */
  health: number;
  /** 养成等级，随累计达标天数提升 */
  level: number;
  /** 累计达标天数 */
  streakDays: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 已注册到应用中的宠物包（合并了 manifest 与磁盘位置） */
export interface InstalledPet {
  folderId: string;
  folderPath: string;
  manifest: PetManifest;
  spritesheetUrl: string;
}

/**
 * Pet Package 标准规范（事实标准，参考社区常见桌宠素材约定，如 vscode-pets / pi-pets 等）
 *
 * 一个宠物包 = 一个文件夹（或对应的 .zip 压缩包），必须满足：
 *
 *   <pet-folder>/
 *     pet.json           必需。元信息 + 动画帧配置，字段见 PetManifest。
 *     spritesheet.webp   必需（文件名不强制叫这个，但 pet.json.spritesheetPath 必须指向
 *                         该文件夹内一张实际存在的图片，支持 webp/png/gif/jpg）。
 *
 * pet.json 必填字段：id、displayName、spritesheetPath、animations（至少包含 idle 一项）。
 * 其余字段均为可选，缺省时由导入流程自动补全合理默认值。
 *
 * 兼容性：
 *  - 若压缩包/文件夹内 pet.json 缺失，或 animations 为空，导入流程会基于图片像素尺寸
 *    自动推断网格并生成一份兜底配置（详见 petImportService 的 buildFallbackManifest）。
 *  - zip 包允许 pet.json/图片文件被包在一层子目录中（常见于从 GitHub 下载的 "仓库名-main.zip"），
 *    导入时会自动定位到含 pet.json 或图片的那一层目录。
 */
export const PET_PACKAGE_REQUIRED_FIELDS = ['id', 'displayName', 'spritesheetPath'] as const;

export const PET_PACKAGE_MANIFEST_FILENAME = 'pet.json';

export const PET_PACKAGE_SUPPORTED_IMAGE_EXTENSIONS = ['.webp', '.png', '.gif', '.jpg', '.jpeg'] as const;

export interface PetPackageValidationIssue {
  level: 'error' | 'warning';
  message: string;
}

export interface PetPackageValidationResult {
  valid: boolean;
  issues: PetPackageValidationIssue[];
}
