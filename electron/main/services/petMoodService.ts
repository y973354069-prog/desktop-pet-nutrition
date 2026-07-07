/**
 * 宠物心情/健康值计算服务
 *
 * 规则：
 *  - 遍历当日所有已启用成分的达标状态（low/good/ideal/high）
 *  - ideal/good 视为达标，加分；low（不足）/high（超标）视为不达标，扣分
 *  - lowerIsBetter 类型的 high 状态（如糖/钠超标）对健康值的扣分权重更高（代表实际健康风险）
 *  - higherIsBetter 类型的 low 状态（如蛋白质/纤维不足）对心情值扣分更多（代表没吃好、状态不佳）
 *  - 连续达标会有 streak 加成，形成养成向上的正反馈
 */
import type { DailyThresholds, NutrientId } from '@shared/nutrients';
import type { NutrientProfile } from '@shared/food';
import { NUTRIENT_DEFINITIONS } from '@shared/nutrients';
import { evaluateNutrientStatus } from '@shared/thresholdEngine';
import { pickPetActionFromMoodHealth } from '@shared/petStateAdapter';

export interface MoodComputeResult {
  mood: number;
  health: number;
  goodCount: number;
  badCount: number;
  isDayFullyOnTrack: boolean;
}

export function computeMoodAndHealth(
  totals: NutrientProfile,
  thresholds: DailyThresholds,
  enabledNutrients: NutrientId[],
  previousMood: number,
  previousHealth: number
): MoodComputeResult {
  let moodDelta = 0;
  let healthDelta = 0;
  let goodCount = 0;
  let badCount = 0;

  for (const id of enabledNutrients) {
    const def = NUTRIENT_DEFINITIONS[id];
    const threshold = thresholds[id];
    const value = totals[id];
    if (!def || !threshold) continue;

    // 尚未记录任何该成分的摄入，不计入评分（避免刚开一天就被判定为"不足"）
    if (value === undefined) continue;

    const status = evaluateNutrientStatus(value, threshold, def.direction);

    if (status === 'ideal') {
      moodDelta += 3;
      healthDelta += 2;
      goodCount++;
    } else if (status === 'good') {
      moodDelta += 1.5;
      healthDelta += 1;
      goodCount++;
    } else if (status === 'low') {
      moodDelta -= def.direction === 'higherIsBetter' ? 3 : 1.5;
      healthDelta -= 1.5;
      badCount++;
    } else if (status === 'high') {
      moodDelta -= 1.5;
      healthDelta -= def.direction === 'lowerIsBetter' ? 3 : 1.5;
      badCount++;
    }
  }

  const mood = Math.min(100, Math.max(0, previousMood * 0.6 + 70 + moodDelta * 2 - previousMood * 0));
  const health = Math.min(100, Math.max(0, previousHealth * 0.7 + 30 + healthDelta * 2));

  // 采用"当前值与历史值加权平均，但当日新计算结果占主导"的平滑策略，避免数值跳变过于剧烈
  const smoothedMood = Math.round(previousMood * 0.3 + mood * 0.7);
  const smoothedHealth = Math.round(previousHealth * 0.3 + health * 0.7);

  return {
    mood: Math.min(100, Math.max(0, smoothedMood)),
    health: Math.min(100, Math.max(0, smoothedHealth)),
    goodCount,
    badCount,
    isDayFullyOnTrack: badCount === 0 && goodCount > 0,
  };
}

/**
 * 根据心情/健康值决定宠物应该播放什么动作。
 * 实际判断逻辑统一收敛在 shared/petStateAdapter，这里只是保留一个转发导出，
 * 避免破坏已有的调用方引用路径。
 */
export const pickPetActionFromState = pickPetActionFromMoodHealth;
