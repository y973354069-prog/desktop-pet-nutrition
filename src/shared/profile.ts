/**
 * 用户资料与饮食标准档位相关类型定义
 */

export type Gender = 'male' | 'female' | 'other';

/** 运动量档位 —— 参照常见膳食指南的活动系数分级 */
export type ActivityLevel =
  | 'sedentary' // 久坐少动（几乎不运动）
  | 'light' // 轻度运动（每周1-3天）
  | 'moderate' // 中度运动（每周3-5天）
  | 'active' // 高强度运动（每周6-7天）
  | 'athlete'; // 极高强度（运动员/体力劳动者）

export const ACTIVITY_LEVEL_LABELS: Record<ActivityLevel, string> = {
  sedentary: '久坐少动',
  light: '轻度运动',
  moderate: '中度运动',
  active: '高强度运动',
  athlete: '极高强度/体力劳动',
};

export const ACTIVITY_LEVEL_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

/** 饮食标准严格档位 */
export type StandardTier = 'safe' | 'healthy' | 'strict';

export const STANDARD_TIER_LABELS: Record<StandardTier, string> = {
  safe: '安全就行',
  healthy: '健康饮食',
  strict: '严于律己',
};

export const STANDARD_TIER_DESCRIPTIONS: Record<StandardTier, string> = {
  safe: '仅在明显超标/严重不足时提醒，容忍范围较大，适合刚起步的你',
  healthy: '按照主流膳食指南把关，兼顾生活的弹性与健康',
  strict: '向理想值看齐，更严格的自律标准，适合有明确健康目标的你',
};

export interface UserProfile {
  id: string;
  heightCm: number;
  weightKg: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  standardTier: StandardTier;
  /** 用户选择要展示/跟踪的"额外成分"（核心成分始终展示） */
  enabledExtraNutrients: string[];
  createdAt: string;
  updatedAt: string;
}
