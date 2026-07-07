/**
 * 营养成分定义 —— 全应用共享的唯一事实来源
 * 包含：六大营养素 + 水 + 游离糖 + 细分维生素 + 细分微量元素 + 用户可关注的额外成分
 *
 * 维生素/矿物质细分说明：
 *  - 早期版本 vitamins/minerals 是“综合评分制”（0-100分，粗略估算），
 *    现在拆分为具体的维生素（A/C/D/E/K/B1/B2/B3/B6/B12/叶酸）和矿物质（钙/铁/锌/钾/镁/硒/碘/磷），
 *    以真实计量单位（mg/μg）追踪，能对接 USDA FoodData Central 等开放数据源的标准字段。
 *  - vitamins/minerals 两个综合评分字段予以保留（category 改为 extra，defaultEnabled 改为 false），
 *    仅用于“食物库里只有粗略估算、没有细分数据”时的兜底展示，避免破坏历史数据的兼容性。
 */

export type NutrientId =
  // ---------- 六大营养素 + 水 + 游离糖（核心，默认展示） ----------
  | 'calories' // 总热量
  | 'protein' // 蛋白质
  | 'fat' // 脂肪
  | 'carbohydrate' // 碳水化合物
  | 'water' // 水（含饮水+食物含水）
  | 'freeSugar' // 游离糖
  // ---------- 细分维生素（脂溶性 A/D/E/K + 水溶性 B族/C） ----------
  | 'vitaminA' // 维生素A（视黄醇当量）
  | 'vitaminD' // 维生素D
  | 'vitaminE' // 维生素E
  | 'vitaminK' // 维生素K
  | 'vitaminC' // 维生素C
  | 'vitaminB1' // 维生素B1（硫胺素）
  | 'vitaminB2' // 维生素B2（核黄素）
  | 'vitaminB3' // 维生素B3（烟酸）
  | 'vitaminB6' // 维生素B6
  | 'vitaminB12' // 维生素B12
  | 'folate' // 叶酸（维生素B9）
  // ---------- 细分微量元素 ----------
  | 'calcium' // 钙
  | 'iron' // 铁
  | 'zinc' // 锌
  | 'potassium' // 钾
  | 'magnesium' // 镁
  | 'selenium' // 硒
  | 'iodine' // 碘
  | 'phosphorus' // 磷
  // ---------- 历史兼容：综合评分字段（无细分数据时兜底展示） ----------
  | 'vitamins' // 维生素综合评分（兼容旧数据/粗估数据）
  | 'minerals' // 矿物质综合评分（兼容旧数据/粗估数据）
  // ---------- 其他需关注/需限制的成分 ----------
  | 'sodium' // 钠/盐
  | 'cholesterol' // 胆固醇
  | 'saturatedFat' // 饱和脂肪
  | 'fiber' // 膳食纤维
  | 'caffeine'; // 咖啡因

export type NutrientCategory = 'core' | 'extra';

/** 营养素大类分组，用于 UI 分组展示（设置页/仪表盘细分列表） */
export type NutrientGroup = 'macro' | 'vitamin' | 'mineral' | 'other';

export type NutrientDirection =
  /** 数值越高越好，低于标准需要提醒补充（如蛋白质、膳食纤维、水、各类维生素矿物质） */
  | 'higherIsBetter'
  /** 数值越低越好，超过标准需要警告（如游离糖、钠、胆固醇、饱和脂肪、咖啡因） */
  | 'lowerIsBetter'
  /** 需要落在区间内，过高过低都提醒（如总热量、碳水） */
  | 'rangeIsBest';

export interface NutrientDefinition {
  id: NutrientId;
  name: string;
  /** 简短别名，用于空间紧张的场景（如维生素A简写"VA"） */
  shortName?: string;
  unit: string;
  category: NutrientCategory;
  group: NutrientGroup;
  direction: NutrientDirection;
  /** 核心六大营养素+水+游离糖 默认必须展示，extra 类可由用户选择是否展示 */
  defaultEnabled: boolean;
  description: string;
  icon: string;
}

export const NUTRIENT_DEFINITIONS: Record<NutrientId, NutrientDefinition> = {
  calories: {
    id: 'calories',
    name: '总热量',
    unit: 'kcal',
    category: 'core',
    group: 'macro',
    direction: 'rangeIsBest',
    defaultEnabled: true,
    description: '每日摄入总能量，过高易致肥胖，过低影响代谢与体力',
    icon: '🔥',
  },
  protein: {
    id: 'protein',
    name: '蛋白质',
    unit: 'g',
    category: 'core',
    group: 'macro',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '构成肌肉、修复组织的重要营养素',
    icon: '🥩',
  },
  fat: {
    id: 'fat',
    name: '脂肪',
    unit: 'g',
    category: 'core',
    group: 'macro',
    direction: 'rangeIsBest',
    defaultEnabled: true,
    description: '供能与吸收脂溶性维生素所需，但不宜摄入过多',
    icon: '🥑',
  },
  carbohydrate: {
    id: 'carbohydrate',
    name: '碳水化合物',
    unit: 'g',
    category: 'core',
    group: 'macro',
    direction: 'rangeIsBest',
    defaultEnabled: true,
    description: '人体主要供能来源',
    icon: '🍚',
  },
  water: {
    id: 'water',
    name: '水分',
    unit: 'ml',
    category: 'core',
    group: 'macro',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '每日饮水与食物含水总量',
    icon: '💧',
  },
  freeSugar: {
    id: 'freeSugar',
    name: '游离糖',
    unit: 'g',
    category: 'core',
    group: 'macro',
    direction: 'lowerIsBetter',
    defaultEnabled: true,
    description: '添加糖及天然存在于蜂蜜/果汁中的糖，摄入过多有健康风险',
    icon: '🍬',
  },

  // ---------- 细分维生素 ----------
  vitaminA: {
    id: 'vitaminA',
    name: '维生素A',
    shortName: 'VA',
    unit: 'μg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '维护视力、免疫功能与皮肤黏膜健康（视黄醇活性当量 RAE）',
    icon: '🥕',
  },
  vitaminD: {
    id: 'vitaminD',
    name: '维生素D',
    shortName: 'VD',
    unit: 'μg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '促进钙磷吸收，维护骨骼健康，日照不足人群易缺乏',
    icon: '☀️',
  },
  vitaminE: {
    id: 'vitaminE',
    name: '维生素E',
    shortName: 'VE',
    unit: 'mg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '抗氧化，保护细胞膜，常见于坚果与植物油',
    icon: '🌰',
  },
  vitaminK: {
    id: 'vitaminK',
    name: '维生素K',
    shortName: 'VK',
    unit: 'μg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '参与凝血功能与骨代谢，主要来自绿叶蔬菜',
    icon: '🥬',
  },
  vitaminC: {
    id: 'vitaminC',
    name: '维生素C',
    shortName: 'VC',
    unit: 'mg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '抗氧化、促进铁吸收与胶原蛋白合成，主要来自新鲜果蔬',
    icon: '🍊',
  },
  vitaminB1: {
    id: 'vitaminB1',
    name: '维生素B1',
    shortName: 'B1',
    unit: 'mg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '硫胺素，参与糖代谢供能，维护神经系统功能',
    icon: '🌾',
  },
  vitaminB2: {
    id: 'vitaminB2',
    name: '维生素B2',
    shortName: 'B2',
    unit: 'mg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '核黄素，参与能量代谢，维护皮肤黏膜健康',
    icon: '🥛',
  },
  vitaminB3: {
    id: 'vitaminB3',
    name: '维生素B3',
    shortName: 'B3',
    unit: 'mg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '烟酸，参与能量代谢与DNA修复',
    icon: '🍗',
  },
  vitaminB6: {
    id: 'vitaminB6',
    name: '维生素B6',
    shortName: 'B6',
    unit: 'mg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '参与蛋白质代谢与神经递质合成',
    icon: '🍌',
  },
  vitaminB12: {
    id: 'vitaminB12',
    name: '维生素B12',
    shortName: 'B12',
    unit: 'μg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '维护神经系统与红细胞生成，仅存在于动物性食物，素食者易缺乏',
    icon: '🐟',
  },
  folate: {
    id: 'folate',
    name: '叶酸',
    shortName: 'B9',
    unit: 'μg',
    category: 'extra',
    group: 'vitamin',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '维生素B9，参与细胞分裂与DNA合成，备孕/孕期尤为重要',
    icon: '🥦',
  },

  // ---------- 细分微量元素 ----------
  calcium: {
    id: 'calcium',
    name: '钙',
    unit: 'mg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '构成骨骼牙齿的主要成分，维护肌肉与神经功能',
    icon: '🦴',
  },
  iron: {
    id: 'iron',
    name: '铁',
    unit: 'mg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '构成血红蛋白，参与氧气运输，缺乏易致贫血',
    icon: '🩸',
  },
  zinc: {
    id: 'zinc',
    name: '锌',
    unit: 'mg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '维护免疫功能、伤口愈合与味觉嗅觉',
    icon: '🦪',
  },
  potassium: {
    id: 'potassium',
    name: '钾',
    unit: 'mg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '维护体液平衡与心脏、肌肉正常功能',
    icon: '🍌',
  },
  magnesium: {
    id: 'magnesium',
    name: '镁',
    unit: 'mg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '参与300多种酶反应，维护神经肌肉与骨骼健康',
    icon: '🌿',
  },
  selenium: {
    id: 'selenium',
    name: '硒',
    unit: 'μg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '抗氧化微量元素，维护甲状腺功能与免疫系统',
    icon: '🌰',
  },
  iodine: {
    id: 'iodine',
    name: '碘',
    unit: 'μg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '合成甲状腺激素的必需元素，主要来自海产品与碘盐',
    icon: '🌊',
  },
  phosphorus: {
    id: 'phosphorus',
    name: '磷',
    unit: 'mg',
    category: 'extra',
    group: 'mineral',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '构成骨骼牙齿与细胞膜，参与能量代谢',
    icon: '🧱',
  },

  // ---------- 历史兼容：综合评分字段 ----------
  vitamins: {
    id: 'vitamins',
    name: '维生素（综合）',
    unit: '分',
    category: 'extra',
    group: 'other',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '综合维生素摄入评分（依据果蔬摄入多样性粗略估算，仅在食物无细分数据时展示）',
    icon: '🍊',
  },
  minerals: {
    id: 'minerals',
    name: '矿物质（综合）',
    unit: '分',
    category: 'extra',
    group: 'other',
    direction: 'higherIsBetter',
    defaultEnabled: false,
    description: '综合矿物质摄入评分（钙铁锌钾镁等，仅在食物无细分数据时展示）',
    icon: '⛰️',
  },

  // ---------- 其他需关注/需限制的成分 ----------
  sodium: {
    id: 'sodium',
    name: '钠(盐)',
    unit: 'mg',
    category: 'extra',
    group: 'other',
    direction: 'lowerIsBetter',
    defaultEnabled: true,
    description: '钠摄入量，换算约为食盐用量的参考指标',
    icon: '🧂',
  },
  cholesterol: {
    id: 'cholesterol',
    name: '胆固醇',
    unit: 'mg',
    category: 'extra',
    group: 'other',
    direction: 'lowerIsBetter',
    defaultEnabled: true,
    description: '过量摄入可能增加心血管疾病风险',
    icon: '🥚',
  },
  saturatedFat: {
    id: 'saturatedFat',
    name: '饱和脂肪',
    unit: 'g',
    category: 'extra',
    group: 'other',
    direction: 'lowerIsBetter',
    defaultEnabled: true,
    description: '过量摄入与心血管疾病风险相关',
    icon: '🧈',
  },
  fiber: {
    id: 'fiber',
    name: '膳食纤维',
    unit: 'g',
    category: 'extra',
    group: 'other',
    direction: 'higherIsBetter',
    defaultEnabled: true,
    description: '促进肠道蠕动，有益肠道健康',
    icon: '🌾',
  },
  caffeine: {
    id: 'caffeine',
    name: '咖啡因',
    unit: 'mg',
    category: 'extra',
    group: 'other',
    direction: 'lowerIsBetter',
    defaultEnabled: true,
    description: '适量提神，过量可能影响睡眠与心脏负担',
    icon: '☕',
  },
};

export const NUTRIENT_ORDER: NutrientId[] = [
  // 六大营养素 + 水 + 游离糖
  'calories',
  'protein',
  'fat',
  'carbohydrate',
  'water',
  'freeSugar',
  // 常见易缺乏、优先展示的维生素/矿物质
  'vitaminA',
  'vitaminC',
  'vitaminD',
  'vitaminE',
  'vitaminK',
  'calcium',
  'iron',
  // 其余细分维生素
  'vitaminB1',
  'vitaminB2',
  'vitaminB3',
  'vitaminB6',
  'vitaminB12',
  'folate',
  // 其余细分矿物质
  'zinc',
  'potassium',
  'magnesium',
  'selenium',
  'iodine',
  'phosphorus',
  // 历史兼容综合评分
  'vitamins',
  'minerals',
  // 其他需关注/限制成分
  'sodium',
  'cholesterol',
  'saturatedFat',
  'fiber',
  'caffeine',
];

/** 按大类分组的营养素顺序标签，供设置页/仪表盘做分组展示 */
export const NUTRIENT_GROUP_LABELS: Record<NutrientGroup, string> = {
  macro: '基础营养素',
  vitamin: '维生素',
  mineral: '微量元素',
  other: '其他成分',
};

export const NUTRIENT_GROUP_ORDER: NutrientGroup[] = ['macro', 'vitamin', 'mineral', 'other'];

/** 一份"每种成分的三档阈值" —— 上限 / 标准 / 理想 */
export interface NutrientThreshold {
  /** 允许的下限（低于此值视为不足，higherIsBetter/rangeIsBest 类型使用） */
  min?: number;
  /** 标准值/目标值（居中参考线） */
  target: number;
  /** 允许的上限（高于此值视为超标，lowerIsBetter/rangeIsBest 类型使用） */
  max?: number;
}

export type DailyThresholds = Record<NutrientId, NutrientThreshold>;
