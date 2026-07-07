import { NUTRIENT_DEFINITIONS, NUTRIENT_ORDER, NUTRIENT_GROUP_ORDER, NUTRIENT_GROUP_LABELS } from '@shared/nutrients';
import type { NutrientId, DailyThresholds, NutrientGroup } from '@shared/nutrients';
import { evaluateNutrientStatus, type NutrientStatus } from '@shared/thresholdEngine';
import type { NutrientProfile } from '@shared/food';
import type { UserProfile } from '@shared/profile';

export interface NutrientDisplayItem {
  id: NutrientId;
  name: string;
  icon: string;
  unit: string;
  value: number;
  target: number;
  max?: number;
  min?: number;
  percentOfTarget: number;
  status: NutrientStatus;
}

export const STATUS_LABELS: Record<NutrientStatus, string> = {
  low: '不足，需补充',
  good: '正常',
  ideal: '理想',
  high: '超标，需注意',
  unknown: '暂无数据',
};

export const STATUS_COLORS: Record<NutrientStatus, string> = {
  low: '#ffb703',
  good: '#6bd94f',
  ideal: '#6fd8ff',
  high: '#ff8080',
  unknown: 'rgba(255,255,255,0.3)',
};

export function getVisibleNutrientIds(profile: UserProfile | null): NutrientId[] {
  return NUTRIENT_ORDER.filter((id) => {
    const def = NUTRIENT_DEFINITIONS[id];
    if (def.category === 'core') return true;
    return profile ? profile.enabledExtraNutrients.includes(id) : def.defaultEnabled;
  });
}

/** 按 NutrientGroup 大类对一组 NutrientId 做分组，返回非空分组及各自的 id 列表（用于设置页/仪表盘的分组展示） */
export function groupNutrientIds(ids: NutrientId[]): Array<{ group: NutrientGroup; label: string; ids: NutrientId[] }> {
  return NUTRIENT_GROUP_ORDER.map((group) => ({
    group,
    label: NUTRIENT_GROUP_LABELS[group],
    ids: ids.filter((id) => NUTRIENT_DEFINITIONS[id].group === group),
  })).filter((g) => g.ids.length > 0);
}

export function buildNutrientDisplayList(
  totals: NutrientProfile,
  thresholds: DailyThresholds | null,
  visibleIds: NutrientId[]
): NutrientDisplayItem[] {
  return visibleIds.map((id) => {
    const def = NUTRIENT_DEFINITIONS[id];
    const threshold = thresholds?.[id];
    const value = totals[id] ?? 0;

    let status: NutrientStatus = 'unknown';
    if (threshold) {
      status = evaluateNutrientStatus(value, threshold, def.direction);
    }

    const target = threshold?.target ?? 0;
    const percentOfTarget = target > 0 ? Math.min(160, Math.round((value / target) * 100)) : 0;

    return {
      id,
      name: def.name,
      icon: def.icon,
      unit: def.unit,
      value,
      target,
      max: threshold?.max,
      min: threshold?.min,
      percentOfTarget,
      status,
    };
  });
}
