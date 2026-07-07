/**
 * 外部数据源食物名称 —— 中英文翻译辅助
 *
 * 背景：
 *   - USDA FoodData Central 是纯英文数据库，用户输入中文关键词（如"苹果"）几乎搜不到任何结果；
 *   - USDA 返回的食物名称本身也是英文（如 "Apples, raw"），直接展示给中文用户不够友好；
 *   - Open Food Facts 虽然支持中文关键词搜索，但很多国际品牌/基础食材的 product_name 也是英文。
 *
 * 当前项目未接入真实翻译/大模型 API，这里维护一份常见食材/成分英中对照词典，用于：
 *   1. 搜索前：把用户输入的中文关键词转换为对应英文，再去请求 USDA（同时仍保留原始中文词给 OFF 使用，
 *      OFF 中文支持较好，不做替换）；
 *   2. 展示时：把结果名称中出现的已知英文词汇替换/追加为中文，未覆盖到的词汇保留英文原文，
 *      不会因词典缺失而丢失信息。
 *
 * 词典仅覆盖高频基础食材，不追求完全覆盖；后续如接入真实翻译 API，可直接替换这里两个函数的实现，
 * 对外的调用方式保持不变。
 */

/** 常见食材中英对照表（key 为中文，value 为搜索 USDA 时使用的英文关键词） */
const ZH_TO_EN: Record<string, string> = {
  苹果: 'apple',
  香蕉: 'banana',
  橙子: 'orange',
  橘子: 'orange',
  葡萄: 'grape',
  西瓜: 'watermelon',
  草莓: 'strawberry',
  蓝莓: 'blueberry',
  芒果: 'mango',
  菠萝: 'pineapple',
  牛油果: 'avocado',
  鳄梨: 'avocado',
  梨: 'pear',
  桃子: 'peach',
  樱桃: 'cherry',
  柠檬: 'lemon',
  猕猴桃: 'kiwi',
  米饭: 'rice',
  白米饭: 'white rice',
  面条: 'noodle',
  馒头: 'steamed bun',
  面包: 'bread',
  全麦面包: 'whole wheat bread',
  燕麦: 'oatmeal',
  燕麦片: 'oatmeal',
  玉米: 'corn',
  红薯: 'sweet potato',
  地瓜: 'sweet potato',
  土豆: 'potato',
  马铃薯: 'potato',
  鸡胸肉: 'chicken breast',
  鸡蛋: 'egg',
  猪肉: 'pork',
  猪里脊肉: 'pork loin',
  五花肉: 'pork belly',
  牛肉: 'beef',
  牛腩: 'beef brisket',
  鸭肉: 'duck',
  三文鱼: 'salmon',
  鲑鱼: 'salmon',
  虾: 'shrimp',
  带鱼: 'hairtail fish',
  生蚝: 'oyster',
  牡蛎: 'oyster',
  西兰花: 'broccoli',
  花椰菜: 'broccoli',
  菠菜: 'spinach',
  西红柿: 'tomato',
  番茄: 'tomato',
  黄瓜: 'cucumber',
  胡萝卜: 'carrot',
  生菜: 'lettuce',
  芹菜: 'celery',
  白菜: 'cabbage',
  卷心菜: 'cabbage',
  洋葱: 'onion',
  大蒜: 'garlic',
  青椒: 'green pepper',
  茄子: 'eggplant',
  蘑菇: 'mushroom',
  牛奶: 'milk',
  纯牛奶: 'milk',
  酸奶: 'yogurt',
  原味酸奶: 'plain yogurt',
  芝士: 'cheese',
  奶酪: 'cheese',
  黄油: 'butter',
  豆腐: 'tofu',
  豆浆: 'soy milk',
  杏仁: 'almond',
  核桃: 'walnut',
  花生: 'peanut',
  腰果: 'cashew',
  白开水: 'water',
  可乐: 'cola',
  橙汁: 'orange juice',
  果汁: 'juice',
  咖啡: 'coffee',
  黑咖啡: 'black coffee',
  拿铁: 'latte',
  奶茶: 'milk tea',
  薯片: 'potato chips',
  巧克力: 'chocolate',
  蛋糕: 'cake',
  冰淇淋: 'ice cream',
  雪糕: 'ice cream',
  饼干: 'cookie',
  曲奇: 'cookie',
  汉堡: 'hamburger',
  披萨: 'pizza',
  薯条: 'french fries',
  炸鸡: 'fried chicken',
};

/** 英中对照（用于结果展示翻译），key 为小写英文，value 为中文；按词条长度降序匹配，避免短词提前命中长词内部 */
const EN_TO_ZH: Record<string, string> = Object.fromEntries(
  Object.entries(ZH_TO_EN).map(([zh, en]) => [en.toLowerCase(), zh])
);

// 补充一些 USDA/OFF 常见的额外英文描述词，便于结果翻译覆盖度更高（不影响搜索方向）
Object.assign(EN_TO_ZH, {
  'apples, raw': '苹果（生）',
  'bananas, raw': '香蕉（生）',
  'chicken, broilers or fryers, breast, meat only, raw': '鸡胸肉（生）',
  'eggs, grade a, large, egg whole, raw': '鸡蛋（全蛋，生）',
  'milk, whole': '全脂牛奶',
  'rice, white, long-grain, regular, raw, unenriched': '白米（长粒）',
  raw: '生',
  cooked: '熟',
  boiled: '煮',
  roasted: '烤',
  fried: '炸',
  grilled: '烤（炭火）',
  steamed: '蒸',
  whole: '全',
  fresh: '新鲜',
  frozen: '冷冻',
  canned: '罐装',
  dried: '干',
  unsweetened: '无糖',
  sweetened: '加糖',
});

const EN_KEYS_BY_LENGTH_DESC = Object.keys(EN_TO_ZH).sort((a, b) => b.length - a.length);

/**
 * 将用户输入的搜索关键词尽量转换为英文，供 USDA 搜索使用。
 * 命中词典则返回英文；未命中（例如已经是英文，或词典未覆盖的中文词）则原样返回，
 * 保证任何输入都不会因翻译失败而无法搜索。
 */
export function translateQueryToEnglish(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return trimmed;

  const direct = ZH_TO_EN[trimmed];
  if (direct) return direct;

  // 非精确匹配时，尝试子串命中（如用户输入"新鲜苹果"这类带修饰词的短语）
  for (const [zh, en] of Object.entries(ZH_TO_EN)) {
    if (trimmed.includes(zh)) return en;
  }

  return trimmed;
}

/**
 * 将外部数据源返回的英文食物名尽量翻译为中文展示。
 * 词典未覆盖的部分保留英文原文，格式为"中文翻译（英文原名）"或纯英文原名（完全未命中时），
 * 避免因翻译缺失而丢失原始信息，用户仍可根据英文原名判断具体食物。
 */
export function translateNameToChinese(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;

  const lower = trimmed.toLowerCase();

  // 完整匹配优先（如词典里补充的完整 USDA 描述短语）
  if (EN_TO_ZH[lower]) {
    return `${EN_TO_ZH[lower]}（${trimmed}）`;
  }

  // 找出名称中第一个能命中的关键词（按词长降序，优先匹配更具体的词组）
  for (const key of EN_KEYS_BY_LENGTH_DESC) {
    if (lower.includes(key)) {
      return `${EN_TO_ZH[key]}（${trimmed}）`;
    }
  }

  // 完全未命中，原样返回英文（好过强行输出错误翻译）
  return trimmed;
}
