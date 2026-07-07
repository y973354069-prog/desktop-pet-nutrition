/**
 * Open Food Facts API 客户端
 *
 * 官方文档：https://openfoodfacts.github.io/openfoodfacts-server/api/
 * - 完全免费、无需 API Key、社区维护的全球开源食品数据库
 * - 强项是"包装食品"（有条形码的商品），覆盖大量中国本地品牌商品（如卫龙、康师傅、蒙牛等），
 *   可作为 USDA（更偏基础食材/美国数据）之外的重要补充，尤其适合中文场景的包装食品。
 * - 数据由社区自由编辑，字段完整度参差不齐，这里做了容错处理（缺失字段直接跳过）。
 */
import type { NutrientProfile } from '@shared/food';
import type { ExternalFoodSearchItem } from '@shared/food';
import { OFF_NUTRIENT_FIELD_MAP, convertToTargetUnit } from './nutrientMapping';
import { translateNameToChinese } from './foodNameTranslator';

// world.openfoodfacts.org 会自动按需路由，中文关键词搜索也可正常命中中国产品
const OFF_SEARCH_BASE = 'https://world.openfoodfacts.org/cgi/search.pl';
const OFF_PRODUCT_BASE = 'https://world.openfoodfacts.org/api/v2/product';

interface OffNutriments {
  [key: string]: number | string | undefined;
}

interface OffProduct {
  code: string;
  product_name?: string;
  product_name_zh?: string;
  brands?: string;
  image_front_small_url?: string;
  nutriments?: OffNutriments;
}

interface OffSearchResponse {
  products?: OffProduct[];
}

/** 把 OFF 的 nutriments 字段统一转换为应用内 NutrientProfile（每100g/100ml） */
function mapOffNutrients(nutriments: OffNutriments | undefined): NutrientProfile {
  const profile: NutrientProfile = {};
  if (!nutriments) return profile;

  for (const [field, mapping] of Object.entries(OFF_NUTRIENT_FIELD_MAP)) {
    const raw = nutriments[field];
    if (raw === undefined || raw === null) continue;
    const numeric = typeof raw === 'number' ? raw : parseFloat(raw);
    if (Number.isNaN(numeric)) continue;

    const converted = convertToTargetUnit(mapping.id, numeric, mapping.unit);
    // salt_100g 与 sodium_100g 都映射到 sodium：sodium_100g（若存在）通常比盐换算值更直接准确，
    // 由于 OFF_NUTRIENT_FIELD_MAP 遍历顺序中 sodium_100g 排在 salt_100g 之后，后者会自然覆盖前者的估算值，
    // 这里直接赋值即可依赖遍历顺序得到更精确的结果
    profile[mapping.id] = converted;
  }

  return profile;
}

function pickProductName(product: OffProduct): string {
  // OFF 若已提供中文名（product_name_zh）直接使用，最准确；否则对英文名尝试词典翻译，
  // 翻译不到时保留英文原名，不强行输出错误结果
  if (product.product_name_zh) return product.product_name_zh;
  if (product.product_name) return translateNameToChinese(product.product_name);
  return '未命名商品';
}

/**
 * 按关键词搜索 Open Food Facts（支持中文品牌/商品名，如"卫龙""蒙牛"等）
 */
export async function searchOffFoods(query: string, limit = 15): Promise<ExternalFoodSearchItem[]> {
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: String(limit),
    fields: 'code,product_name,product_name_zh,brands,image_front_small_url,nutriments',
  });

  const res = await fetch(`${OFF_SEARCH_BASE}?${params.toString()}`);
  if (!res.ok) {
    throw new Error(`Open Food Facts 请求失败：HTTP ${res.status}`);
  }

  const data = (await res.json()) as OffSearchResponse;
  const products = data.products ?? [];

  return products
    .filter((p) => p.product_name || p.product_name_zh)
    .slice(0, limit)
    .map((product) => ({
      externalId: product.code,
      source: 'openfoodfacts' as const,
      name: pickProductName(product),
      brand: product.brands || undefined,
      per100: mapOffNutrients(product.nutriments),
      imageUrl: product.image_front_small_url || undefined,
    }));
}

/** 按条形码/产品 code 拉取单个商品详情 */
export async function getOffFoodDetail(code: string): Promise<{ name: string; per100: NutrientProfile }> {
  const res = await fetch(`${OFF_PRODUCT_BASE}/${encodeURIComponent(code)}.json`);
  if (!res.ok) {
    throw new Error(`Open Food Facts 请求失败：HTTP ${res.status}`);
  }

  const data = (await res.json()) as { product?: OffProduct; status?: number };
  if (!data.product) {
    throw new Error('未找到该条码对应的商品');
  }

  return {
    name: pickProductName(data.product),
    per100: mapOffNutrients(data.product.nutriments),
  };
}
