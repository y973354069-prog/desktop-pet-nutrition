/**
 * 营养标准计算引擎
 *
 * 输入：用户身高/体重/年龄/性别/运动量档位 + 饮食标准严格档位（安全/健康/严于律己）
 * 输出：每种营养成分的三档阈值（上限 upperLimit / 标准 target / 理想 ideal）
 *
 * 计算方法基于常见公共膳食营养学公约（Mifflin-St Jeor 基础代谢公式 + 中国居民膳食指南 DRIs 的常见比例关系），
 * 这是一个"规则引擎"实现；后续可以将本模块替换/增强为调用大模型个性化分析，接口签名保持不变即可平滑升级。
 */

import type { DailyThresholds, NutrientThreshold } from './nutrients';
import type { ActivityLevel, Gender, StandardTier } from './profile';
import { ACTIVITY_LEVEL_FACTORS } from './profile';

export interface ThresholdInput {
  heightCm: number;
  weightKg: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
  standardTier: StandardTier;
}

/** 基础代谢率 BMR（Mifflin-St Jeor 公式） */
function calcBmr({ heightCm, weightKg, age, gender }: ThresholdInput): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (gender === 'male') return base + 5;
  if (gender === 'female') return base - 161;
  return base - 78; // other: 取男女均值的近似折中
}

/** 每日总消耗 TDEE */
function calcTdee(input: ThresholdInput): number {
  const bmr = calcBmr(input);
  return bmr * ACTIVITY_LEVEL_FACTORS[input.activityLevel];
}

/**
 * 严格档位对每个方向类型的阈值收紧系数。
 * safe：容忍范围大（上限更宽松，下限更宽松）
 * healthy：主流膳食指南标准
 * strict：向理想值看齐，收紧上限、抬高下限
 */
const TIER_ADJUST: Record<
  StandardTier,
  { upperLimitMultiplier: number; lowerFloorMultiplier: number; idealPull: number }
> = {
  safe: { upperLimitMultiplier: 1.25, lowerFloorMultiplier: 0.75, idealPull: 0.0 },
  healthy: { upperLimitMultiplier: 1.1, lowerFloorMultiplier: 0.9, idealPull: 0.5 },
  strict: { upperLimitMultiplier: 1.0, lowerFloorMultiplier: 1.0, idealPull: 1.0 },
};

function buildThreshold(
  target: number,
  tier: StandardTier,
  opts: { upperRatio?: number; lowerRatio?: number; hasMin?: boolean; hasMax?: boolean }
): NutrientThreshold {
  const adjust = TIER_ADJUST[tier];
  const result: NutrientThreshold = { target: Math.round(target) };
  if (opts.hasMax !== false) {
    const baseUpperRatio = opts.upperRatio ?? 1.2;
    const upper = target * baseUpperRatio * adjust.upperLimitMultiplier;
    result.max = Math.round(upper);
  }
  if (opts.hasMin !== false) {
    const baseLowerRatio = opts.lowerRatio ?? 0.8;
    const lower = target * baseLowerRatio * adjust.lowerFloorMultiplier;
    result.min = Math.round(lower);
  }
  return result;
}

/**
 * 计算给定用户画像 + 标准档位下的每日营养阈值
 */
export function computeDailyThresholds(input: ThresholdInput): DailyThresholds {
  const tdee = calcTdee(input);
  const { weightKg, standardTier } = input;

  // 热量：目标即 TDEE，区间为 target 的 [0.85, 1.15]，strict 档更贴近 target
  const calories = buildThreshold(tdee, standardTier, { upperRatio: 1.15, lowerRatio: 0.85 });

  // 蛋白质：按体重 1.0-1.6 g/kg，标准取 1.2g/kg（healthy 基准），higherIsBetter 只关注 min
  const proteinTarget = weightKg * 1.2;
  const protein = buildThreshold(proteinTarget, standardTier, { hasMax: false, lowerRatio: 0.75 });

  // 脂肪：占总热量 20%-30%，标准 25%，1g脂肪=9kcal
  const fatTarget = (tdee * 0.25) / 9;
  const fat = buildThreshold(fatTarget, standardTier, { upperRatio: 1.3, lowerRatio: 0.7 });

  // 碳水化合物：占总热量 50%-60%，标准 55%，1g碳水=4kcal
  const carbTarget = (tdee * 0.55) / 4;
  const carbohydrate = buildThreshold(carbTarget, standardTier, { upperRatio: 1.25, lowerRatio: 0.75 });

  // 维生素/矿物质：综合评分制 0-100（历史兼容字段），标准以 target=100 为满分，只有 min 下限提醒
  const vitamins = buildThreshold(100, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const minerals = buildThreshold(100, standardTier, { hasMax: false, lowerRatio: 0.7 });

  // ---------- 细分维生素/微量元素 ----------
  // 基准值参考《中国居民膳食营养素参考摄入量》成人 RNI/AI 与 WHO/NIH 公开标准，
  // 按性别做基础值微调（女性铁/叶酸需求更高，男性部分项目略高），仅 higherIsBetter 关注下限，
  // 一律另设一个较宽松的"耐受上限 UL"参考值用于超量提醒（strict 档更贴近该上限）。
  const isFemale = input.gender === 'female';

  const vitaminA = buildThreshold(isFemale ? 700 : 800, standardTier, { upperRatio: 3000 / (isFemale ? 700 : 800), hasMax: true, lowerRatio: 0.7 });
  const vitaminD = buildThreshold(10, standardTier, { upperRatio: 5, hasMax: true, lowerRatio: 0.7 });
  const vitaminE = buildThreshold(14, standardTier, { upperRatio: 700 / 14, hasMax: true, lowerRatio: 0.7 });
  const vitaminK = buildThreshold(80, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const vitaminC = buildThreshold(100, standardTier, { upperRatio: 2000 / 100, hasMax: true, lowerRatio: 0.7 });
  const vitaminB1 = buildThreshold(1.4, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const vitaminB2 = buildThreshold(1.4, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const vitaminB3 = buildThreshold(15, standardTier, { upperRatio: 35 / 15, hasMax: true, lowerRatio: 0.7 });
  const vitaminB6 = buildThreshold(1.4, standardTier, { upperRatio: 60 / 1.4, hasMax: true, lowerRatio: 0.7 });
  const vitaminB12 = buildThreshold(2.4, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const folate = buildThreshold(400, standardTier, { upperRatio: 1000 / 400, hasMax: true, lowerRatio: 0.7 });

  const calcium = buildThreshold(800, standardTier, { upperRatio: 2000 / 800, hasMax: true, lowerRatio: 0.7 });
  const iron = buildThreshold(isFemale ? 20 : 12, standardTier, { upperRatio: 42 / (isFemale ? 20 : 12), hasMax: true, lowerRatio: 0.7 });
  const zinc = buildThreshold(isFemale ? 7.5 : 12.5, standardTier, { upperRatio: 40 / (isFemale ? 7.5 : 12.5), hasMax: true, lowerRatio: 0.7 });
  const potassium = buildThreshold(2000, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const magnesium = buildThreshold(330, standardTier, { hasMax: false, lowerRatio: 0.7 });
  const selenium = buildThreshold(60, standardTier, { upperRatio: 400 / 60, hasMax: true, lowerRatio: 0.7 });
  const iodine = buildThreshold(120, standardTier, { upperRatio: 600 / 120, hasMax: true, lowerRatio: 0.7 });
  const phosphorus = buildThreshold(720, standardTier, { upperRatio: 3500 / 720, hasMax: true, lowerRatio: 0.7 });

  // 水分：按体重 30-40ml/kg，标准 35ml/kg，再加运动量修正
  const activityWaterBonus = ACTIVITY_LEVEL_FACTORS[input.activityLevel] > 1.5 ? 300 : 0;
  const waterTarget = weightKg * 35 + activityWaterBonus;
  const water = buildThreshold(waterTarget, standardTier, { hasMax: false, lowerRatio: 0.75 });

  // 游离糖：WHO建议 < 总热量 5%-10%，标准 5%，1g糖=4kcal，仅关注上限
  const freeSugarTarget = (tdee * 0.05) / 4;
  const freeSugar = buildThreshold(freeSugarTarget, standardTier, {
    hasMin: false,
    upperRatio: standardTier === 'strict' ? 1.0 : 2.0,
  });

  // 钠：中国膳食指南建议 < 2000mg（约合5g盐），仅关注上限
  const sodiumTarget = 2000;
  const sodium = buildThreshold(sodiumTarget, standardTier, { hasMin: false, upperRatio: 1.0 });

  // 胆固醇：一般建议 < 300mg，仅关注上限
  const cholesterolTarget = 300;
  const cholesterol = buildThreshold(cholesterolTarget, standardTier, { hasMin: false, upperRatio: 1.0 });

  // 饱和脂肪：占总热量 <10%，1g=9kcal，仅关注上限
  const saturatedFatTarget = (tdee * 0.1) / 9;
  const saturatedFat = buildThreshold(saturatedFatTarget, standardTier, { hasMin: false, upperRatio: 1.0 });

  // 膳食纤维：标准 25-30g，取 27g 为基准，按体重/1000kcal微调，仅关注下限
  const fiberTarget = Math.max(25, (tdee / 1000) * 14);
  const fiber = buildThreshold(fiberTarget, standardTier, { hasMax: false, lowerRatio: 0.7 });

  // 咖啡因：一般建议 < 400mg，仅关注上限
  const caffeineTarget = 400;
  const caffeine = buildThreshold(caffeineTarget, standardTier, { hasMin: false, upperRatio: 1.0 });

  return {
    calories,
    protein,
    fat,
    carbohydrate,
    water,
    freeSugar,
    vitaminA,
    vitaminD,
    vitaminE,
    vitaminK,
    vitaminC,
    vitaminB1,
    vitaminB2,
    vitaminB3,
    vitaminB6,
    vitaminB12,
    folate,
    calcium,
    iron,
    zinc,
    potassium,
    magnesium,
    selenium,
    iodine,
    phosphorus,
    vitamins,
    minerals,
    sodium,
    cholesterol,
    saturatedFat,
    fiber,
    caffeine,
  };
}

/** 单项营养素的达标状态 */
export type NutrientStatus = 'low' | 'good' | 'ideal' | 'high' | 'unknown';

export function evaluateNutrientStatus(
  value: number,
  threshold: NutrientThreshold,
  direction: 'higherIsBetter' | 'lowerIsBetter' | 'rangeIsBest'
): NutrientStatus {
  const { min, max, target } = threshold;

  if (direction === 'higherIsBetter') {
    if (min !== undefined && value < min) return 'low';
    // 部分维生素/矿物质设有耐受上限 UL（如维生素A、钙、铁等），超过时提示注意，避免"越多越好"的误解
    if (max !== undefined && value > max) return 'high';
    if (value >= target) return 'ideal';
    return 'good';
  }

  if (direction === 'lowerIsBetter') {
    if (max !== undefined && value > max) return 'high';
    if (value <= target * 0.7) return 'ideal';
    return 'good';
  }

  // rangeIsBest
  if (min !== undefined && value < min) return 'low';
  if (max !== undefined && value > max) return 'high';
  const diffRatio = Math.abs(value - target) / target;
  if (diffRatio <= 0.1) return 'ideal';
  return 'good';
}
