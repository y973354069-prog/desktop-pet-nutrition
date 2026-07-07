/**
 * 内置常见食物成分预设库
 * 数值均为"每100g可食部"的近似值，参考中国食物成分表 & USDA FoodData Central 公开数据整理，用于日常估算，非精确医学数据。
 * 现已为大多数条目补全具体维生素（vitaminA/C/D/E/K/B1/B2/B3/B6/B12/folate）与微量元素
 * （calcium/iron/zinc/potassium/magnesium/selenium/iodine/phosphorus）数据。
 * vitamins / minerals （综合评分，0-100）仍保留作为历史兼容字段，新代码应优先使用细分字段。
 */
import type { FoodCategory, NutrientProfile } from '@shared/food';

export interface BuiltinFoodSeed {
  name: string;
  aliases: string[];
  category: FoodCategory;
  per100: NutrientProfile;
  commonServingGrams?: number;
  commonServingLabel?: string;
}

export const BUILTIN_FOODS: BuiltinFoodSeed[] = [
  // ---------- 主食 ----------
  {
    name: '米饭',
    aliases: ['白米饭', '大米饭', '米', 'rice'],
    category: 'staple',
    per100: { calories: 116, protein: 2.6, fat: 0.3, carbohydrate: 25.9, fiber: 0.3, vitamins: 5, minerals: 8, sodium: 2, water: 71, magnesium: 12, phosphorus: 43, potassium: 35, iron: 0.2, zinc: 0.5, vitaminB1: 0.02, vitaminB3: 0.4, folate: 3 },
    commonServingGrams: 150,
    commonServingLabel: '一碗（约150g）',
  },
  {
    name: '馒头',
    aliases: ['白面馒头', 'mantou'],
    category: 'staple',
    per100: { calories: 223, protein: 7, fat: 1.1, carbohydrate: 47, fiber: 1.5, vitamins: 5, minerals: 10, sodium: 165, calcium: 20, iron: 1.2, magnesium: 14, phosphorus: 78, potassium: 90, vitaminB1: 0.1, vitaminB2: 0.06, vitaminB3: 1.3, folate: 10 },
    commonServingGrams: 100,
    commonServingLabel: '一个（约100g）',
  },
  {
    name: '面条',
    aliases: ['挂面', '面', 'noodle'],
    category: 'staple',
    per100: { calories: 138, protein: 4.5, fat: 0.7, carbohydrate: 28, fiber: 1.0, vitamins: 5, minerals: 8, sodium: 220, calcium: 8, iron: 1.0, magnesium: 10, phosphorus: 45, potassium: 45, vitaminB1: 0.05, vitaminB3: 0.9, folate: 8 },
    commonServingGrams: 200,
    commonServingLabel: '一碗（约200g熟面）',
  },
  {
    name: '全麦面包',
    aliases: ['全麦吐司', 'whole wheat bread'],
    category: 'staple',
    per100: { calories: 246, protein: 8.8, fat: 3.3, carbohydrate: 45, fiber: 6.5, vitamins: 10, minerals: 15, sodium: 380, calcium: 100, iron: 2.5, magnesium: 65, phosphorus: 200, potassium: 250, zinc: 1.8, vitaminB1: 0.25, vitaminB2: 0.12, vitaminB3: 4.5, vitaminE: 0.5, folate: 30 },
    commonServingGrams: 60,
    commonServingLabel: '两片（约60g）',
  },
  {
    name: '燕麦片',
    aliases: ['燕麦', 'oatmeal', 'oats'],
    category: 'staple',
    per100: { calories: 367, protein: 15, fat: 6.7, carbohydrate: 61, fiber: 10.6, vitamins: 12, minerals: 20, sodium: 3, calcium: 52, iron: 4.3, magnesium: 138, phosphorus: 400, potassium: 400, zinc: 3.6, selenium: 28, vitaminB1: 0.5, vitaminB2: 0.1, vitaminB3: 1, vitaminE: 0.7, folate: 32 },
    commonServingGrams: 40,
    commonServingLabel: '一份干燕麦（约40g）',
  },
  {
    name: '玉米',
    aliases: ['甜玉米', 'corn'],
    category: 'staple',
    per100: { calories: 112, protein: 4, fat: 1.2, carbohydrate: 22.8, fiber: 2.9, vitamins: 15, minerals: 12, sodium: 1, vitaminA: 10, vitaminC: 6.8, magnesium: 37, phosphorus: 89, potassium: 270, folate: 42, vitaminB1: 0.15, vitaminB3: 1.7 },
    commonServingGrams: 200,
    commonServingLabel: '一根（约200g）',
  },
  {
    name: '红薯',
    aliases: ['地瓜', '番薯', 'sweet potato'],
    category: 'staple',
    per100: { calories: 86, protein: 1.6, fat: 0.1, carbohydrate: 20.1, fiber: 3, vitamins: 25, minerals: 10, sodium: 55, vitaminA: 709, vitaminC: 2.4, vitaminE: 0.3, potassium: 337, magnesium: 25, folate: 11, vitaminB6: 0.2 },
    commonServingGrams: 150,
    commonServingLabel: '一个中等（约150g）',
  },

  // ---------- 肉蛋 ----------
  {
    name: '鸡胸肉',
    aliases: ['鸡胸', 'chicken breast'],
    category: 'meat',
    per100: { calories: 133, protein: 27, fat: 1.9, carbohydrate: 0, fiber: 0, vitamins: 8, minerals: 10, sodium: 63, cholesterol: 73, phosphorus: 220, potassium: 256, zinc: 0.7, selenium: 22, vitaminB3: 10.9, vitaminB6: 0.6, vitaminB12: 0.3 },
    commonServingGrams: 150,
    commonServingLabel: '一块（约150g）',
  },
  {
    name: '鸡蛋',
    aliases: ['蛋', 'egg', '鸡蛋羹', '水煮蛋'],
    category: 'meat',
    per100: { calories: 144, protein: 13, fat: 8.8, carbohydrate: 2.8, fiber: 0, vitamins: 20, minerals: 15, sodium: 131, cholesterol: 585, saturatedFat: 2.8, vitaminA: 160, vitaminD: 2, vitaminE: 1, vitaminB2: 0.5, vitaminB12: 1.1, folate: 47, calcium: 56, iron: 1.8, zinc: 1.3, selenium: 30, phosphorus: 198 },
    commonServingGrams: 50,
    commonServingLabel: '一个（约50g）',
  },
  {
    name: '猪里脊肉',
    aliases: ['瘦肉', '猪肉', 'pork'],
    category: 'meat',
    per100: { calories: 155, protein: 20, fat: 7.9, carbohydrate: 0.7, fiber: 0, vitamins: 10, minerals: 12, sodium: 57, cholesterol: 68, saturatedFat: 2.8, vitaminB1: 0.5, vitaminB3: 5, vitaminB6: 0.4, vitaminB12: 0.6, phosphorus: 189, potassium: 313, zinc: 1.9, selenium: 27 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '五花肉',
    aliases: ['猪五花', 'pork belly', '红烧肉用肉'],
    category: 'meat',
    per100: { calories: 393, protein: 13, fat: 37, carbohydrate: 0, fiber: 0, vitamins: 8, minerals: 8, sodium: 55, cholesterol: 88, saturatedFat: 14, vitaminB1: 0.3, vitaminB3: 3.5, phosphorus: 120, potassium: 200, zinc: 1.5, selenium: 15 },
    commonServingGrams: 100,
    commonServingLabel: '一份（约100g）',
  },
  {
    name: '牛肉',
    aliases: ['牛里脊', 'beef', '瘦牛肉'],
    category: 'meat',
    per100: { calories: 125, protein: 20, fat: 4.2, carbohydrate: 1.8, fiber: 0, vitamins: 12, minerals: 20, sodium: 55, cholesterol: 58, saturatedFat: 1.6, iron: 2.6, zinc: 4.8, vitaminB3: 4.8, vitaminB6: 0.5, vitaminB12: 2.6, phosphorus: 200, potassium: 320, selenium: 15 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '牛腩',
    aliases: ['炖牛肉用', 'beef brisket'],
    category: 'meat',
    per100: { calories: 246, protein: 18, fat: 19, carbohydrate: 0, fiber: 0, vitamins: 10, minerals: 15, sodium: 60, cholesterol: 70, saturatedFat: 8, iron: 2.2, zinc: 4, vitaminB3: 3.8, vitaminB12: 2, phosphorus: 160, potassium: 270 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '鸭肉',
    aliases: ['烤鸭', 'duck'],
    category: 'meat',
    per100: { calories: 240, protein: 15.5, fat: 19.7, carbohydrate: 0.2, fiber: 0, vitamins: 10, minerals: 10, sodium: 68, cholesterol: 94, saturatedFat: 5, iron: 2.4, zinc: 1.9, vitaminB3: 4.3, vitaminB12: 0.4, phosphorus: 156, potassium: 240, selenium: 14 },
    commonServingGrams: 100,
    commonServingLabel: '一份（约100g）',
  },

  // ---------- 水产 ----------
  {
    name: '三文鱼',
    aliases: ['鲑鱼', 'salmon'],
    category: 'seafood',
    per100: { calories: 139, protein: 22, fat: 5.4, carbohydrate: 0, fiber: 0, vitamins: 20, minerals: 15, sodium: 44, cholesterol: 55, saturatedFat: 1.2, vitaminD: 11, vitaminB12: 3.2, vitaminB3: 8.5, vitaminB6: 0.6, selenium: 24, phosphorus: 240, potassium: 384 },
    commonServingGrams: 150,
    commonServingLabel: '一份刺身/煎（约150g）',
  },
  {
    name: '虾',
    aliases: ['基围虾', '白灼虾', 'shrimp'],
    category: 'seafood',
    per100: { calories: 93, protein: 18.6, fat: 0.8, carbohydrate: 2.8, fiber: 0, vitamins: 10, minerals: 25, sodium: 165, cholesterol: 273, saturatedFat: 0.2, iron: 1.6, zinc: 1.6, selenium: 40, iodine: 35, phosphorus: 200, potassium: 220, vitaminB12: 1.1 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g，带壳约200g）',
  },
  {
    name: '带鱼',
    aliases: ['白带鱼', 'hairtail'],
    category: 'seafood',
    per100: { calories: 127, protein: 17.7, fat: 4.9, carbohydrate: 3.1, fiber: 0, vitamins: 10, minerals: 15, sodium: 150, cholesterol: 76, saturatedFat: 1.5, vitaminD: 5, vitaminB12: 1.5, selenium: 36, phosphorus: 190, potassium: 280 },
    commonServingGrams: 150,
    commonServingLabel: '一段（约150g）',
  },
  {
    name: '生蚝',
    aliases: ['牡蛎', 'oyster'],
    category: 'seafood',
    per100: { calories: 57, protein: 5.3, fat: 2.1, carbohydrate: 4.9, fiber: 0, vitamins: 15, minerals: 40, sodium: 106, cholesterol: 45, saturatedFat: 0.5, zinc: 39, iron: 5, selenium: 45, iodine: 65, vitaminB12: 8.9, phosphorus: 156, potassium: 220 },
    commonServingGrams: 100,
    commonServingLabel: '3-4只（约100g）',
  },

  // ---------- 蔬菜 ----------
  {
    name: '西兰花',
    aliases: ['花椰菜', 'broccoli'],
    category: 'vegetable',
    per100: { calories: 34, protein: 2.8, fat: 0.4, carbohydrate: 6.6, fiber: 2.6, vitamins: 45, minerals: 25, sodium: 33, water: 89, vitaminA: 31, vitaminC: 89, vitaminK: 102, folate: 63, calcium: 47, iron: 0.7, potassium: 316, magnesium: 21 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '菠菜',
    aliases: ['spinach'],
    category: 'vegetable',
    per100: { calories: 24, protein: 2.6, fat: 0.3, carbohydrate: 4.5, fiber: 1.7, vitamins: 40, minerals: 30, sodium: 85, water: 91, vitaminA: 469, vitaminC: 28, vitaminK: 483, vitaminE: 2, folate: 194, calcium: 99, iron: 2.7, magnesium: 79, potassium: 558 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '西红柿',
    aliases: ['番茄', 'tomato'],
    category: 'vegetable',
    per100: { calories: 19, protein: 0.9, fat: 0.2, carbohydrate: 4, fiber: 1.2, vitamins: 25, minerals: 10, sodium: 5, water: 94, vitaminA: 42, vitaminC: 14, vitaminK: 7.9, vitaminE: 0.5, folate: 15, potassium: 237, magnesium: 11 },
    commonServingGrams: 150,
    commonServingLabel: '一个（约150g）',
  },
  {
    name: '黄瓜',
    aliases: ['cucumber'],
    category: 'vegetable',
    per100: { calories: 15, protein: 0.8, fat: 0.2, carbohydrate: 2.9, fiber: 0.5, vitamins: 10, minerals: 8, sodium: 4, water: 96, vitaminC: 2.8, vitaminK: 16, potassium: 147, magnesium: 13 },
    commonServingGrams: 150,
    commonServingLabel: '一根（约150g）',
  },
  {
    name: '胡萝卜',
    aliases: ['carrot'],
    category: 'vegetable',
    per100: { calories: 39, protein: 1, fat: 0.2, carbohydrate: 8.8, fiber: 2.8, vitamins: 35, minerals: 12, sodium: 71, water: 88, vitaminA: 835, vitaminC: 5.9, vitaminK: 13, potassium: 320, folate: 19 },
    commonServingGrams: 100,
    commonServingLabel: '一根（约100g）',
  },
  {
    name: '土豆',
    aliases: ['马铃薯', 'potato'],
    category: 'vegetable',
    per100: { calories: 77, protein: 2, fat: 0.2, carbohydrate: 17.5, fiber: 1.8, vitamins: 15, minerals: 15, sodium: 6, water: 78, vitaminC: 20, vitaminB6: 0.3, potassium: 425, magnesium: 23, folate: 16 },
    commonServingGrams: 150,
    commonServingLabel: '一个中等（约150g）',
  },
  {
    name: '生菜',
    aliases: ['莴苣叶', 'lettuce'],
    category: 'vegetable',
    per100: { calories: 15, protein: 1.4, fat: 0.2, carbohydrate: 2.3, fiber: 1.3, vitamins: 20, minerals: 10, sodium: 28, water: 95, vitaminA: 148, vitaminC: 9.2, vitaminK: 103, folate: 38, potassium: 194 },
    commonServingGrams: 100,
    commonServingLabel: '一份（约100g）',
  },
  {
    name: '芹菜',
    aliases: ['celery'],
    category: 'vegetable',
    per100: { calories: 16, protein: 1, fat: 0.2, carbohydrate: 3.3, fiber: 1.6, vitamins: 12, minerals: 15, sodium: 80, water: 94, vitaminA: 22, vitaminC: 3.1, vitaminK: 29, potassium: 260, folate: 36 },
    commonServingGrams: 100,
    commonServingLabel: '一份（约100g）',
  },

  // ---------- 水果 ----------
  {
    name: '苹果',
    aliases: ['apple'],
    category: 'fruit',
    // 注：完整水果中的糖分未脱离细胞结构，按 WHO 游离糖定义不计入 freeSugar（碳水化合物已包含全部天然糖分）
    per100: { calories: 52, protein: 0.3, fat: 0.2, carbohydrate: 13.8, fiber: 2.4, vitamins: 15, minerals: 8, sodium: 1, water: 86, vitaminC: 4.6, vitaminK: 2.2, potassium: 107, vitaminA: 3 },
    commonServingGrams: 200,
    commonServingLabel: '一个（约200g）',
  },
  {
    name: '香蕉',
    aliases: ['banana'],
    category: 'fruit',
    // 注：完整水果，不计入游离糖
    per100: { calories: 89, protein: 1.1, fat: 0.3, carbohydrate: 22.8, fiber: 2.6, vitamins: 15, minerals: 20, sodium: 1, water: 75, vitaminC: 8.7, vitaminB6: 0.4, potassium: 358, magnesium: 27, folate: 20 },
    commonServingGrams: 120,
    commonServingLabel: '一根（约120g）',
  },
  {
    name: '西瓜',
    aliases: ['watermelon'],
    category: 'fruit',
    // 注：完整水果，不计入游离糖
    per100: { calories: 30, protein: 0.6, fat: 0.2, carbohydrate: 7.6, fiber: 0.4, vitamins: 10, minerals: 6, sodium: 1, water: 92, vitaminA: 28, vitaminC: 8.1, potassium: 112 },
    commonServingGrams: 300,
    commonServingLabel: '一大块（约300g）',
  },
  {
    name: '橙子',
    aliases: ['橘子', 'orange'],
    category: 'fruit',
    // 注：完整水果，不计入游离糖（注意与下方"橙汁"区分——榨汁后糖分脱离细胞结构，WHO定义计入游离糖）
    per100: { calories: 47, protein: 0.9, fat: 0.1, carbohydrate: 11.8, fiber: 2.4, vitamins: 30, minerals: 8, sodium: 0, water: 87, vitaminC: 53, vitaminA: 11, folate: 30, potassium: 181, calcium: 40 },
    commonServingGrams: 150,
    commonServingLabel: '一个（约150g）',
  },
  {
    name: '葡萄',
    aliases: ['grape'],
    category: 'fruit',
    // 注：完整水果，不计入游离糖
    per100: { calories: 69, protein: 0.7, fat: 0.2, carbohydrate: 18.1, fiber: 0.9, vitamins: 8, minerals: 6, sodium: 2, water: 81, vitaminC: 3.2, vitaminK: 14.6, potassium: 191 },
    commonServingGrams: 150,
    commonServingLabel: '一小串（约150g）',
  },
  {
    name: '牛油果',
    aliases: ['鳄梨', 'avocado'],
    category: 'fruit',
    per100: { calories: 160, protein: 2, fat: 14.7, carbohydrate: 8.5, fiber: 6.7, vitamins: 20, minerals: 15, sodium: 7, saturatedFat: 2.1, water: 73, vitaminE: 2.1, vitaminK: 21, vitaminC: 10, folate: 81, potassium: 485, magnesium: 29 },
    commonServingGrams: 100,
    commonServingLabel: '半个（约100g）',
  },

  // ---------- 奶制品 ----------
  {
    name: '纯牛奶',
    aliases: ['牛奶', 'milk'],
    category: 'dairy',
    // 注：牛奶中的碳水化合物几乎全部是乳糖，WHO明确将乳制品中天然存在的乳糖排除在游离糖之外，故不计入 freeSugar
    per100: { calories: 65, protein: 3.2, fat: 3.6, carbohydrate: 4.8, fiber: 0, vitamins: 15, minerals: 20, sodium: 40, cholesterol: 14, saturatedFat: 2.3, water: 88, calcium: 113, vitaminA: 46, vitaminD: 1.3, vitaminB2: 0.18, vitaminB12: 0.45, potassium: 150, phosphorus: 84 },
    commonServingGrams: 250,
    commonServingLabel: '一杯（约250ml）',
  },
  {
    name: '原味酸奶',
    aliases: ['无糖酸奶', '酸奶', 'yogurt', '希腊酸奶'],
    category: 'dairy',
    // 注：原味酸奶未额外添加糖，碳水化合物主要是发酵后残留的乳糖，按WHO定义不计入游离糖
    per100: { calories: 61, protein: 3.5, fat: 3.3, carbohydrate: 4.7, fiber: 0, vitamins: 10, minerals: 15, sodium: 40, cholesterol: 15, saturatedFat: 1.7, water: 87, calcium: 120, vitaminB2: 0.14, vitaminB12: 0.37, potassium: 155, phosphorus: 95 },
    commonServingGrams: 150,
    commonServingLabel: '一杯（约150g）',
  },
  {
    name: '风味酸奶',
    aliases: ['加糖酸奶', '果味酸奶', 'flavored yogurt'],
    category: 'dairy',
    // 注：市售风味/果味酸奶通常额外添加糖，该部分才计入游离糖（不含额外添加糖的乳糖部分不计入）
    per100: { calories: 90, protein: 2.7, fat: 2.5, carbohydrate: 13, fiber: 0, vitamins: 10, minerals: 15, sodium: 45, freeSugar: 9, cholesterol: 12, saturatedFat: 1.5, water: 82, calcium: 105, vitaminB2: 0.13, vitaminB12: 0.35, potassium: 140, phosphorus: 90 },
    commonServingGrams: 150,
    commonServingLabel: '一杯（约150g）',
  },
  {
    name: '芝士',
    aliases: ['奶酪', 'cheese'],
    category: 'dairy',
    per100: { calories: 328, protein: 25, fat: 23, carbohydrate: 3.5, fiber: 0, vitamins: 10, minerals: 25, sodium: 620, cholesterol: 75, saturatedFat: 15, calcium: 721, vitaminA: 265, vitaminB2: 0.33, vitaminB12: 0.83, zinc: 3.1, phosphorus: 512 },
    commonServingGrams: 20,
    commonServingLabel: '一片（约20g）',
  },

  // ---------- 豆制品/坚果 ----------
  {
    name: '豆腐',
    aliases: ['tofu'],
    category: 'bean',
    per100: { calories: 82, protein: 8.1, fat: 3.7, carbohydrate: 4.2, fiber: 0.4, vitamins: 8, minerals: 15, sodium: 7, water: 82, calcium: 164, iron: 2, magnesium: 30, phosphorus: 97, potassium: 121, folate: 15 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '豆浆',
    aliases: ['soy milk'],
    category: 'bean',
    per100: { calories: 33, protein: 3, fat: 1.6, carbohydrate: 2.5, fiber: 1.1, vitamins: 5, minerals: 10, sodium: 3, water: 92, calcium: 10, iron: 0.6, magnesium: 12, potassium: 118, folate: 6 },
    commonServingGrams: 250,
    commonServingLabel: '一杯（约250ml）',
  },
  {
    name: '杏仁',
    aliases: ['almond'],
    category: 'bean',
    per100: { calories: 579, protein: 21, fat: 50, carbohydrate: 22, fiber: 12.5, vitamins: 20, minerals: 30, sodium: 1, saturatedFat: 3.8, vitaminE: 25.6, calcium: 269, iron: 3.7, magnesium: 270, phosphorus: 481, potassium: 733, zinc: 3.1 },
    commonServingGrams: 20,
    commonServingLabel: '一小把（约20g）',
  },
  {
    name: '核桃',
    aliases: ['walnut'],
    category: 'bean',
    per100: { calories: 654, protein: 15, fat: 65, carbohydrate: 14, fiber: 6.7, vitamins: 12, minerals: 20, sodium: 2, saturatedFat: 6.1, vitaminE: 0.7, folate: 98, calcium: 98, iron: 2.9, magnesium: 158, phosphorus: 346, potassium: 441, zinc: 3.1 },
    commonServingGrams: 20,
    commonServingLabel: '2-3个（约20g）',
  },

  // ---------- 饮品 ----------
  {
    name: '白开水',
    aliases: ['水', 'water', '饮用水'],
    category: 'drink',
    per100: { calories: 0, protein: 0, fat: 0, carbohydrate: 0, fiber: 0, vitamins: 0, minerals: 0, sodium: 0, water: 100 },
    commonServingGrams: 250,
    commonServingLabel: '一杯（约250ml）',
  },
  {
    name: '可乐',
    aliases: ['coca cola', '碳酸饮料'],
    category: 'drink',
    // 注：全部为制造商添加糖，符合WHO游离糖定义
    per100: { calories: 43, protein: 0, fat: 0, carbohydrate: 11.2, fiber: 0, vitamins: 0, minerals: 0, sodium: 4, freeSugar: 10.6, caffeine: 10, water: 89, potassium: 1, phosphorus: 9 },
    commonServingGrams: 330,
    commonServingLabel: '一罐（约330ml）',
  },
  {
    name: '橙汁',
    aliases: ['果汁', 'orange juice'],
    category: 'drink',
    // 注：果汁榨取后糖分脱离果肉细胞结构，WHO明确将果汁/浓缩果汁中的糖列入游离糖
    per100: { calories: 45, protein: 0.7, fat: 0.2, carbohydrate: 10.4, fiber: 0.2, vitamins: 20, minerals: 5, sodium: 1, freeSugar: 8.5, water: 88, vitaminC: 40, folate: 30, potassium: 190 },
    commonServingGrams: 250,
    commonServingLabel: '一杯（约250ml）',
  },
  {
    name: '拿铁咖啡',
    aliases: ['latte', '牛奶咖啡'],
    category: 'drink',
    // 注：默认不额外加糖的拿铁，碳水主要来自牛奶乳糖，不计入游离糖；如加糖/加糖浆需按实际添加量另算
    per100: { calories: 45, protein: 2, fat: 2, carbohydrate: 4, fiber: 0, vitamins: 4, minerals: 8, sodium: 25, caffeine: 25, water: 88, calcium: 70, vitaminB2: 0.1, potassium: 90 },
    commonServingGrams: 350,
    commonServingLabel: '一杯中杯（约350ml）',
  },
  {
    name: '美式咖啡',
    aliases: ['黑咖啡', 'americano'],
    category: 'drink',
    per100: { calories: 2, protein: 0.1, fat: 0, carbohydrate: 0.3, fiber: 0, vitamins: 0, minerals: 2, sodium: 2, caffeine: 40, water: 99, potassium: 49, magnesium: 3 },
    commonServingGrams: 350,
    commonServingLabel: '一杯中杯（约350ml）',
  },
  {
    name: '奶茶',
    aliases: ['milk tea', '珍珠奶茶'],
    category: 'drink',
    // 注：标准糖度奶茶，含大量制作方添加的白糖/糖浆
    per100: { calories: 65, protein: 0.8, fat: 2.2, carbohydrate: 11, fiber: 0.2, vitamins: 0, minerals: 2, sodium: 20, freeSugar: 9, caffeine: 15, saturatedFat: 1.8, water: 80, calcium: 30, potassium: 40 },
    commonServingGrams: 500,
    commonServingLabel: '一杯（约500ml）',
  },
  {
    name: '功能饮料',
    aliases: ['红牛', '能量饮料', 'energy drink'],
    category: 'drink',
    // 注：全部为制造商添加糖
    per100: { calories: 46, protein: 0, fat: 0, carbohydrate: 11, fiber: 0, vitamins: 5, minerals: 2, sodium: 25, freeSugar: 11, caffeine: 32, water: 88, vitaminB3: 8, vitaminB6: 1, vitaminB12: 1.2 },
    commonServingGrams: 250,
    commonServingLabel: '一罐（约250ml）',
  },

  // ---------- 零食/甜点 ----------
  {
    name: '薯片',
    aliases: ['chips'],
    category: 'snack',
    // 注：原味咸味薯片本身不额外添加糖，碳水化合物主要是淀粉，不计入游离糖
    per100: { calories: 547, protein: 5.9, fat: 35, carbohydrate: 53, fiber: 3.8, vitamins: 2, minerals: 5, sodium: 550, saturatedFat: 11, vitaminC: 8, potassium: 1200, magnesium: 60 },
    commonServingGrams: 50,
    commonServingLabel: '一小包（约50g）',
  },
  {
    name: '巧克力',
    aliases: ['chocolate'],
    category: 'snack',
    // 注：制作过程中大量添加白糖，糖分占比高
    per100: { calories: 546, protein: 6.3, fat: 31, carbohydrate: 61, fiber: 3.4, vitamins: 2, minerals: 8, sodium: 24, freeSugar: 48, saturatedFat: 18, caffeine: 20, iron: 2.4, magnesium: 63, phosphorus: 175, potassium: 372, calcium: 73 },
    commonServingGrams: 30,
    commonServingLabel: '一小条（约30g）',
  },
  {
    name: '蛋糕',
    aliases: ['奶油蛋糕', 'cake'],
    category: 'snack',
    // 注：制作过程中添加大量白糖/糖浆
    per100: { calories: 347, protein: 5.5, fat: 15, carbohydrate: 48, fiber: 0.5, vitamins: 3, minerals: 4, sodium: 250, freeSugar: 30, cholesterol: 80, saturatedFat: 6, calcium: 60, vitaminA: 90, potassium: 90 },
    commonServingGrams: 100,
    commonServingLabel: '一块（约100g）',
  },
  {
    name: '冰淇淋',
    aliases: ['雪糕', 'ice cream'],
    category: 'snack',
    // 注：制作过程中添加大量白糖
    per100: { calories: 207, protein: 3.5, fat: 11, carbohydrate: 24, fiber: 0.5, vitamins: 3, minerals: 6, sodium: 70, freeSugar: 21, cholesterol: 40, saturatedFat: 6.8, calcium: 128, vitaminA: 108, potassium: 199 },
    commonServingGrams: 100,
    commonServingLabel: '一份（约100g）',
  },
  {
    name: '曲奇饼干',
    aliases: ['cookie', '饼干'],
    category: 'snack',
    // 注：制作过程中添加大量白糖
    per100: { calories: 502, protein: 5.6, fat: 25, carbohydrate: 65, fiber: 1.8, vitamins: 1, minerals: 3, sodium: 300, freeSugar: 30, saturatedFat: 13, cholesterol: 30, calcium: 30, iron: 1.8, potassium: 110 },
    commonServingGrams: 40,
    commonServingLabel: '3-4片（约40g）',
  },

  // ---------- 快餐/外卖 ----------
  {
    name: '汉堡',
    aliases: ['burger', '巨无霸'],
    category: 'fastfood',
    // 注：糖分主要来自面包及番茄酱/酱料中的添加糖，数值为估算均值
    per100: { calories: 264, protein: 12.5, fat: 12, carbohydrate: 28, fiber: 1.5, vitamins: 3, minerals: 8, sodium: 480, freeSugar: 2.5, cholesterol: 40, saturatedFat: 5, calcium: 90, iron: 2.2, potassium: 180, phosphorus: 150 },
    commonServingGrams: 220,
    commonServingLabel: '一个（约220g）',
  },
  {
    name: '炸鸡',
    aliases: ['fried chicken', '肯德基', '炸鸡腿'],
    category: 'fastfood',
    per100: { calories: 260, protein: 18, fat: 17, carbohydrate: 10, fiber: 0.5, vitamins: 3, minerals: 8, sodium: 550, cholesterol: 85, saturatedFat: 4.5, phosphorus: 180, potassium: 220, vitaminB3: 6 },
    commonServingGrams: 150,
    commonServingLabel: '一份（约150g）',
  },
  {
    name: '薯条',
    aliases: ['french fries'],
    category: 'fastfood',
    per100: { calories: 312, protein: 3.4, fat: 15, carbohydrate: 41, fiber: 3.8, vitamins: 5, minerals: 5, sodium: 210, saturatedFat: 2.3, vitaminC: 5.4, potassium: 570, magnesium: 28 },
    commonServingGrams: 100,
    commonServingLabel: '一份中份（约100g）',
  },
  {
    name: '披萨',
    aliases: ['pizza'],
    category: 'fastfood',
    per100: { calories: 266, protein: 11, fat: 10, carbohydrate: 33, fiber: 2.3, vitamins: 5, minerals: 12, sodium: 598, cholesterol: 18, saturatedFat: 4.5, calcium: 150, iron: 2, potassium: 172, phosphorus: 180 },
    commonServingGrams: 150,
    commonServingLabel: '两片（约150g）',
  },
  {
    name: '麻辣烫',
    aliases: ['hot pot street food'],
    category: 'fastfood',
    per100: { calories: 130, protein: 7, fat: 7, carbohydrate: 10, fiber: 1.5, vitamins: 10, minerals: 10, sodium: 680, saturatedFat: 3, cholesterol: 15, vitaminA: 60, vitaminC: 10, potassium: 200 },
    commonServingGrams: 500,
    commonServingLabel: '一份（约500g连汤）',
  },
  {
    name: '盖浇饭',
    aliases: ['外卖盖饭', '快餐盖饭'],
    category: 'fastfood',
    per100: { calories: 168, protein: 7, fat: 6, carbohydrate: 21, fiber: 1, vitamins: 8, minerals: 8, sodium: 420, cholesterol: 25, saturatedFat: 2, iron: 1.2, potassium: 150, phosphorus: 100 },
    commonServingGrams: 400,
    commonServingLabel: '一份（约400g）',
  },

  // ---------- 调味/汤类 ----------
  {
    name: '酱油',
    aliases: ['生抽', '老抽', 'soy sauce'],
    category: 'condiment',
    per100: { calories: 63, protein: 6.1, fat: 0.1, carbohydrate: 8.6, fiber: 0.2, vitamins: 0, minerals: 5, sodium: 5757 },
    commonServingGrams: 10,
    commonServingLabel: '一勺（约10g）',
  },
  {
    name: '食盐',
    aliases: ['盐', 'salt'],
    category: 'condiment',
    per100: { calories: 0, protein: 0, fat: 0, carbohydrate: 0, fiber: 0, vitamins: 0, minerals: 0, sodium: 39000 },
    commonServingGrams: 2,
    commonServingLabel: '一小撮（约2g）',
  },
  {
    name: '番茄鸡蛋汤',
    aliases: ['西红柿蛋汤'],
    category: 'condiment',
    per100: { calories: 35, protein: 2.5, fat: 1.8, carbohydrate: 2.8, fiber: 0.3, vitamins: 15, minerals: 8, sodium: 280, cholesterol: 40, water: 92 },
    commonServingGrams: 300,
    commonServingLabel: '一碗（约300g）',
  },
];
