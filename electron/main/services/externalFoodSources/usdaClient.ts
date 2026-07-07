/**
 * USDA FoodData Central API 客户端
 *
 * 官方文档：https://fdc.nal.usda.gov/api-guide.html
 * - 免费公开数据源，营养素颗粒度最细（覆盖细分维生素/微量元素），推荐作为首选数据源
 * - 需要 api_key（可通过环境变量 USDA_FDC_API_KEY 配置自己申请的 key：https://fdc.nal.usda.gov/api-key-signup.html ）
 * - 未配置时回退使用 DEMO_KEY（仅限轻量测试，限额 30次/小时、50次/天，超额会返回 429）
 */
import type { NutrientProfile } from '@shared/food';
import type { ExternalFoodSearchItem } from '@shared/food';
import { USDA_NUTRIENT_NUMBER_MAP, convertToTargetUnit } from './nutrientMapping';
import { translateQueryToEnglish, translateNameToChinese } from './foodNameTranslator';

const USDA_API_BASE = 'https://api.nal.usda.gov/fdc/v1';

function getApiKey(): string {
  return process.env.USDA_FDC_API_KEY?.trim() || 'DEMO_KEY';
}

interface UsdaFoodNutrient {
  nutrientId?: number;
  nutrientName?: string;
  nutrientNumber?: string;
  unitName?: string;
  value?: number;
  amount?: number;
}

interface UsdaSearchResultFood {
  fdcId: number;
  description: string;
  brandOwner?: string;
  brandName?: string;
  dataType?: string;
  foodNutrients?: UsdaFoodNutrient[];
}

interface UsdaSearchResponse {
  foods?: UsdaSearchResultFood[];
}

/** 把 USDA 返回的 foodNutrients 数组统一转换为应用内 NutrientProfile（每100g/100ml） */
function mapUsdaNutrients(foodNutrients: UsdaFoodNutrient[] | undefined): NutrientProfile {
  const profile: NutrientProfile = {};
  if (!foodNutrients) return profile;

  for (const n of foodNutrients) {
    const number = n.nutrientNumber;
    if (!number) continue;
    const mapping = USDA_NUTRIENT_NUMBER_MAP[number];
    if (!mapping) continue;

    const rawValue = n.value ?? n.amount;
    if (rawValue === undefined || rawValue === null || Number.isNaN(rawValue)) continue;

    const converted = convertToTargetUnit(mapping.id, rawValue, n.unitName || mapping.unit);
    profile[mapping.id] = converted;
  }

  return profile;
}

/** 按关键词搜索 USDA 数据库，返回候选食物列表（已尽量带上 per100 营养成分，避免二次详情请求） */
export async function searchUsdaFoods(query: string, limit = 15): Promise<ExternalFoodSearchItem[]> {
  // USDA 是纯英文数据库，中文关键词直接搜索几乎无法命中，这里先尝试翻译为英文（词典未覆盖时原样透传）
  const englishQuery = translateQueryToEnglish(query);
  const url = `${USDA_API_BASE}/foods/search?api_key=${encodeURIComponent(getApiKey())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: englishQuery,
      pageSize: limit,
      // Foundation/SR Legacy 数据质量与营养素完整度最高，Branded 覆盖更多包装食品但字段常有缺失
      dataType: ['Foundation', 'SR Legacy', 'Survey (FNDDS)', 'Branded'],
    }),
  });

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('USDA API 请求超出限额（DEMO_KEY 限额较低，建议在环境变量 USDA_FDC_API_KEY 中配置自己申请的免费 API Key）');
    }
    throw new Error(`USDA API 请求失败：HTTP ${res.status}`);
  }

  const data = (await res.json()) as UsdaSearchResponse;
  const foods = data.foods ?? [];

  return foods.slice(0, limit).map((food) => ({
    externalId: String(food.fdcId),
    source: 'usda' as const,
    // USDA 返回的名称是英文，翻译为中文展示（词典未覆盖的词汇保留英文原名，不丢失信息）
    name: translateNameToChinese(food.description),
    brand: food.brandOwner || food.brandName || undefined,
    per100: mapUsdaNutrients(food.foodNutrients),
  }));
}

/** 按 fdcId 拉取单个食物的完整详情（用于搜索列表未带全营养素时的补充请求） */
export async function getUsdaFoodDetail(fdcId: string): Promise<{ name: string; per100: NutrientProfile }> {
  const url = `${USDA_API_BASE}/food/${encodeURIComponent(fdcId)}?api_key=${encodeURIComponent(getApiKey())}`;
  const res = await fetch(url);

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error('USDA API 请求超出限额，请稍后重试或配置自己的 API Key');
    }
    throw new Error(`USDA API 请求失败：HTTP ${res.status}`);
  }

  const data = (await res.json()) as UsdaSearchResultFood & { foodNutrients?: UsdaFoodNutrient[] };
  return {
    name: translateNameToChinese(data.description),
    per100: mapUsdaNutrients(data.foodNutrients),
  };
}
