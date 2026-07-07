/**
 * 外部开放数据源 —— 营养素字段映射表
 *
 * 不同数据源对营养成分的命名/编号方式各不相同，这里统一转换为应用内的 NutrientId + 单位（应用内单位约定：
 * 宏量元素 g、钠/钙/铁等常量元素 mg、极微量元素（维生素A/D/K/B12/叶酸/硒/碘）μg），
 * 便于直接落入 NutrientProfile。
 */
import type { NutrientId } from '@shared/nutrients';

/**
 * USDA FoodData Central 使用稳定的"营养素编号"（nutrient number，如 208=热量、203=蛋白质），
 * 该编号体系在 USDA 各类数据集（Foundation/SR Legacy/Branded/FNDDS）中保持一致，是官方文档定义的公开标准。
 * 来源：https://fdc.nal.usda.gov/data-documentation.html （Nutrient 表定义）
 */
export const USDA_NUTRIENT_NUMBER_MAP: Record<string, { id: NutrientId; unit: string }> = {
  '208': { id: 'calories', unit: 'KCAL' },
  '203': { id: 'protein', unit: 'G' },
  '204': { id: 'fat', unit: 'G' },
  '205': { id: 'carbohydrate', unit: 'G' },
  '291': { id: 'fiber', unit: 'G' },
  // 注意：269(Sugars, total 总糖)故意不做映射 —— 总糖包含完整水果/牛奶等天然糖分，
  // 若直接当作游离糖会系统性高估（如苹果、香蕉、纯牛奶本身不含游离糖，但总糖字段会有不小的数值）。
  // 只有 539(Added sugars 添加糖)才符合 WHO 游离糖定义的主体部分，故只映射 539。
  // 副作用：部分包装食品若没有单独的 added sugars 字段，会导致 freeSugar 缺失（好过错误地高估）。
  '539': { id: 'freeSugar', unit: 'G' }, // Added sugars —— 唯一映射到 freeSugar 的字段
  '255': { id: 'water', unit: 'G' },
  '301': { id: 'calcium', unit: 'MG' },
  '303': { id: 'iron', unit: 'MG' },
  '304': { id: 'magnesium', unit: 'MG' },
  '305': { id: 'phosphorus', unit: 'MG' },
  '306': { id: 'potassium', unit: 'MG' },
  '307': { id: 'sodium', unit: 'MG' },
  '309': { id: 'zinc', unit: 'MG' },
  '317': { id: 'selenium', unit: 'UG' },
  '401': { id: 'vitaminC', unit: 'MG' },
  '404': { id: 'vitaminB1', unit: 'MG' },
  '405': { id: 'vitaminB2', unit: 'MG' },
  '406': { id: 'vitaminB3', unit: 'MG' },
  '415': { id: 'vitaminB6', unit: 'MG' },
  '417': { id: 'folate', unit: 'UG' },
  '418': { id: 'vitaminB12', unit: 'UG' },
  '320': { id: 'vitaminA', unit: 'UG' }, // Vitamin A, RAE
  '323': { id: 'vitaminE', unit: 'MG' }, // Vitamin E (alpha-tocopherol)
  '328': { id: 'vitaminD', unit: 'UG' }, // Vitamin D (D2 + D3)
  '430': { id: 'vitaminK', unit: 'UG' }, // Vitamin K (phylloquinone)
  '601': { id: 'cholesterol', unit: 'MG' },
  '606': { id: 'saturatedFat', unit: 'G' },
  '262': { id: 'caffeine', unit: 'MG' },
};

/**
 * Open Food Facts 的 `nutriments` 字段以 `_100g` 后缀提供"每100g/100ml"数值，
 * key 命名基本贴近常见英文营养素名（小写+下划线），单位固定为 g/mg/µg（文档已注明的标准单位）。
 * 来源：https://openfoodfacts.github.io/openfoodfacts-server/api/ref-v2/ （Nutriments 字段说明）
 */
export const OFF_NUTRIENT_FIELD_MAP: Record<string, { id: NutrientId; unit: string }> = {
  'energy-kcal_100g': { id: 'calories', unit: 'KCAL' },
  'proteins_100g': { id: 'protein', unit: 'G' },
  'fat_100g': { id: 'fat', unit: 'G' },
  'carbohydrates_100g': { id: 'carbohydrate', unit: 'G' },
  'fiber_100g': { id: 'fiber', unit: 'G' },
  // 注意：sugars_100g(总糖)故意不映射到 freeSugar —— 原理同 USDA，总糖包含水果/牛奶等天然糖分，
  // 直接使用会系统性高估完整食材的游离糖。只有 added-sugars_100g(添加糖，仅部分包装食品标注)才映射，
  // 未提供该字段时 freeSugar 会缺失，比错误估算更可靠。
  'added-sugars_100g': { id: 'freeSugar', unit: 'G' },
  'salt_100g': { id: 'sodium', unit: 'SALT_G' }, // 特殊：OFF 给的是"盐"当量(g)，需要换算为钠(mg)：mg钠 = g盐 * 1000 / 2.5
  'sodium_100g': { id: 'sodium', unit: 'G' },
  'cholesterol_100g': { id: 'cholesterol', unit: 'MG' },
  'saturated-fat_100g': { id: 'saturatedFat', unit: 'G' },
  'calcium_100g': { id: 'calcium', unit: 'G' },
  'iron_100g': { id: 'iron', unit: 'G' },
  'magnesium_100g': { id: 'magnesium', unit: 'G' },
  'phosphorus_100g': { id: 'phosphorus', unit: 'G' },
  'potassium_100g': { id: 'potassium', unit: 'G' },
  'zinc_100g': { id: 'zinc', unit: 'G' },
  'selenium_100g': { id: 'selenium', unit: 'G' },
  'iodine_100g': { id: 'iodine', unit: 'G' },
  'vitamin-a_100g': { id: 'vitaminA', unit: 'G' },
  'vitamin-d_100g': { id: 'vitaminD', unit: 'G' },
  'vitamin-e_100g': { id: 'vitaminE', unit: 'G' },
  'vitamin-k_100g': { id: 'vitaminK', unit: 'G' },
  'vitamin-c_100g': { id: 'vitaminC', unit: 'G' },
  'vitamin-b1_100g': { id: 'vitaminB1', unit: 'G' },
  'vitamin-b2_100g': { id: 'vitaminB2', unit: 'G' },
  'vitamin-pp_100g': { id: 'vitaminB3', unit: 'G' }, // OFF 里烟酸字段历史命名为 vitamin-pp
  'vitamin-b6_100g': { id: 'vitaminB6', unit: 'G' },
  'vitamin-b9_100g': { id: 'folate', unit: 'G' },
  'vitamin-b12_100g': { id: 'vitaminB12', unit: 'G' },
  'caffeine_100g': { id: 'caffeine', unit: 'G' },
};

/** 应用内 NutrientId 对应的目标存储单位（与 shared/nutrients.ts 的 unit 定义保持一致） */
const TARGET_UNIT: Partial<Record<NutrientId, 'g' | 'mg' | 'ug' | 'kcal'>> = {
  calories: 'kcal',
  protein: 'g',
  fat: 'g',
  carbohydrate: 'g',
  fiber: 'g',
  freeSugar: 'g',
  water: 'g',
  saturatedFat: 'g',
  sodium: 'mg',
  calcium: 'mg',
  iron: 'mg',
  magnesium: 'mg',
  phosphorus: 'mg',
  potassium: 'mg',
  zinc: 'mg',
  selenium: 'ug',
  iodine: 'ug',
  cholesterol: 'mg',
  caffeine: 'mg',
  vitaminA: 'ug',
  vitaminD: 'ug',
  vitaminE: 'mg',
  vitaminK: 'ug',
  vitaminC: 'mg',
  vitaminB1: 'mg',
  vitaminB2: 'mg',
  vitaminB3: 'mg',
  vitaminB6: 'mg',
  folate: 'ug',
  vitaminB12: 'ug',
};

/** 将来源单位数值换算为应用内目标单位数值（g/mg/µg/kcal 之间的换算） */
export function convertToTargetUnit(nutrientId: NutrientId, value: number, sourceUnit: string): number {
  const target = TARGET_UNIT[nutrientId];
  if (!target) return value;

  const unit = sourceUnit.toUpperCase();

  // 特殊：Open Food Facts 的食盐(g) -> 钠(mg)，换算系数为食品科学通用公式：钠(mg) = 盐(g) * 1000 / 2.5
  if (unit === 'SALT_G') {
    return Math.round(((value * 1000) / 2.5) * 100) / 100;
  }

  const toGrams: Record<string, number> = { G: 1, MG: 0.001, UG: 0.000001, KCAL: NaN };
  const sourceInGrams = unit === 'KCAL' ? null : toGrams[unit];

  if (target === 'kcal') return value; // 热量不做单位换算，直接透传

  if (sourceInGrams === null || sourceInGrams === undefined) return value;

  const grams = value * sourceInGrams;
  if (target === 'g') return Math.round(grams * 100) / 100;
  if (target === 'mg') return Math.round(grams * 1000 * 100) / 100;
  if (target === 'ug') return Math.round(grams * 1000000 * 100) / 100;
  return value;
}
