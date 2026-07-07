/**
 * 食物成分与饮食记录相关类型定义
 */

import type { NutrientId } from './nutrients';

/** 单个食物条目的营养成分数据，均以"每100g/100ml可食部"为基准存储 */
export type NutrientProfile = Partial<Record<NutrientId, number>>;

export type FoodCategory =
  | 'staple' // 主食
  | 'meat' // 肉蛋
  | 'seafood' // 水产
  | 'vegetable' // 蔬菜
  | 'fruit' // 水果
  | 'dairy' // 奶制品
  | 'bean' // 豆制品/坚果
  | 'drink' // 饮品
  | 'snack' // 零食/甜点
  | 'condiment' // 调味/汤类
  | 'fastfood' // 快餐/外卖
  | 'other';

export const FOOD_CATEGORY_LABELS: Record<FoodCategory, string> = {
  staple: '主食',
  meat: '肉蛋',
  seafood: '水产',
  vegetable: '蔬菜',
  fruit: '水果',
  dairy: '奶制品',
  bean: '豆制品/坚果',
  drink: '饮品',
  snack: '零食/甜点',
  condiment: '调味/汤类',
  fastfood: '快餐/外卖',
  other: '其他',
};

export interface FoodItem {
  id: string;
  name: string;
  /** 用于模糊搜索的别名/拼音/关键词 */
  aliases: string[];
  category: FoodCategory;
  /** 每100g/100ml的营养成分 */
  per100: NutrientProfile;
  /** 常见的单份重量参考（克），便于快速记录，如"一个鸡蛋约50g" */
  commonServingGrams?: number;
  commonServingLabel?: string;
  /** 是否是用户自定义/AI生成/在线导入后落库的食物（区别于内置预设库） */
  isCustom: boolean;
  source: 'builtin' | 'user' | 'ai' | 'usda' | 'openfoodfacts';
  createdAt: string;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐/零食',
};

/** 一条饮食记录：某天某餐吃了某食物多少克 */
export interface FoodLogEntry {
  id: string;
  foodId: string;
  foodNameSnapshot: string;
  mealType: MealType;
  grams: number;
  /** 记录当时计算出的营养成分快照（克数 * per100 / 100），避免食物库后续变更影响历史统计 */
  nutrientsSnapshot: NutrientProfile;
  loggedAt: string;
  /** 记录日期 YYYY-MM-DD，便于按天聚合 */
  logDate: string;
  note?: string;
  /** 该记录是否来自 AI 文字解析 */
  fromAi: boolean;
}

/** AI 文字分析接口的请求/响应契约（本期先用规则模拟，后续可接入真实大模型） */
export interface AiFoodAnalysisRequest {
  text: string;
}

export interface AiFoodAnalysisResultItem {
  name: string;
  estimatedGrams: number;
  nutrients: NutrientProfile;
  confidence: number; // 0-1
}

export interface AiFoodAnalysisResponse {
  items: AiFoodAnalysisResultItem[];
  raw?: string;
}

/**
 * 在线开放食物数据源相关类型
 * 支持接入 USDA FoodData Central（营养素颗粒度最细，优先）、
 * Open Food Facts（条码/包装食品，全球开源）等公开数据源，
 * 用于补齐本地内置库覆盖不到的食物 & 细分维生素/微量元素数据。
 */
export type ExternalFoodSourceId = 'usda' | 'openfoodfacts';

export const EXTERNAL_FOOD_SOURCE_LABELS: Record<ExternalFoodSourceId, string> = {
  usda: 'USDA FoodData Central',
  openfoodfacts: 'Open Food Facts',
};

/** 在线搜索返回的单条候选结果（尚未落库，供用户预览/选择后再导入） */
export interface ExternalFoodSearchItem {
  /** 数据源内部的唯一标识（USDA 为 fdcId，OFF 为条码/code），用于后续拉取详情 */
  externalId: string;
  source: ExternalFoodSourceId;
  name: string;
  /** 品牌名（主要用于 Open Food Facts 的包装食品） */
  brand?: string;
  /** 搜索列表阶段部分数据源已直接返回营养成分（每100g/100ml），可省去一次详情请求 */
  per100?: NutrientProfile;
  imageUrl?: string;
}

export interface ExternalFoodSearchRequest {
  query: string;
  sources?: ExternalFoodSourceId[];
  limit?: number;
}

export interface ExternalFoodSearchResponse {
  items: ExternalFoodSearchItem[];
  /** 每个数据源各自的错误信息（如未配置 API Key、网络失败等），不阻塞其他数据源的正常结果 */
  errors?: Partial<Record<ExternalFoodSourceId, string>>;
}

/** 将某条在线搜索结果导入为本地食物库条目的请求 */
export interface ExternalFoodImportRequest {
  externalId: string;
  source: ExternalFoodSourceId;
  /** 搜索阶段已经带有 per100 时可直接跳过详情请求，原样落库 */
  per100?: NutrientProfile;
  name?: string;
  category?: FoodCategory;
}
