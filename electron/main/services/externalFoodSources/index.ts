/**
 * 外部开放食物数据源 —— 统一聚合入口
 *
 * 集成策略（按用户需求优先级排序）：
 *   1. USDA FoodData Central —— 首选数据源，营养素颗粒度最细（覆盖全部维生素/微量元素），
 *      公开免费，美国农业部官方维护，权威度高，但中文本地菜肴/包装食品覆盖有限。
 *   2. Open Food Facts —— 次选数据源，全球最大开源包装食品数据库，无需 API Key，
 *      覆盖大量中国本地品牌商品条码数据，补足 USDA 在"包装食品"上的短板。
 *   3. 中文本地场景 —— 通过本地内置库（builtinFoods.ts）覆盖 USDA/OFF 都难以覆盖的
 *      中式家常菜、现制饮品等"无标准包装/无单一品牌"的场景，本地库数值参考中国食物成分表整理。
 *
 * 两个在线数据源相互独立、并行请求，单个数据源失败不影响另一个继续返回结果。
 */
import type { ExternalFoodSearchItem, ExternalFoodSearchResponse, ExternalFoodSourceId } from '@shared/food';
import { searchUsdaFoods, getUsdaFoodDetail } from './usdaClient';
import { searchOffFoods, getOffFoodDetail } from './offClient';

const DEFAULT_SOURCES: ExternalFoodSourceId[] = ['usda', 'openfoodfacts'];

/** 并行向多个开放数据源发起搜索，聚合结果；单个数据源出错时记录 errors 但不影响其他数据源 */
export async function searchExternalFoods(
  query: string,
  sources: ExternalFoodSourceId[] = DEFAULT_SOURCES,
  limitPerSource = 10
): Promise<ExternalFoodSearchResponse> {
  const trimmed = query.trim();
  if (!trimmed) return { items: [] };

  const errors: ExternalFoodSearchResponse['errors'] = {};
  const tasks: Promise<ExternalFoodSearchItem[]>[] = [];

  if (sources.includes('usda')) {
    tasks.push(
      searchUsdaFoods(trimmed, limitPerSource).catch((err) => {
        errors.usda = err instanceof Error ? err.message : String(err);
        return [];
      })
    );
  }
  if (sources.includes('openfoodfacts')) {
    tasks.push(
      searchOffFoods(trimmed, limitPerSource).catch((err) => {
        errors.openfoodfacts = err instanceof Error ? err.message : String(err);
        return [];
      })
    );
  }

  const results = await Promise.all(tasks);
  const items = results.flat();

  return { items, errors: Object.keys(errors).length > 0 ? errors : undefined };
}

/** 按数据源 + externalId 拉取完整详情（用于搜索结果未带全营养素数据时的兜底补充） */
export async function getExternalFoodDetail(
  source: ExternalFoodSourceId,
  externalId: string
): Promise<{ name: string; per100: import('@shared/food').NutrientProfile }> {
  if (source === 'usda') return getUsdaFoodDetail(externalId);
  if (source === 'openfoodfacts') return getOffFoodDetail(externalId);
  throw new Error(`未知的数据源：${source}`);
}
