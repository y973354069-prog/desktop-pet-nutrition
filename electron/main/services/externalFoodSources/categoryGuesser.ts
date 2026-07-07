/**
 * 根据外部数据源返回的食物名称，粗略猜测本地 FoodCategory 分类。
 * USDA/Open Food Facts 均不提供与本地一致的分类体系，这里用关键词规则做启发式映射，
 * 猜错也不影响核心的营养成分数据准确性，只影响 UI 分类展示/图标。
 */
import type { FoodCategory } from '@shared/food';

const CATEGORY_KEYWORDS: Array<{ category: FoodCategory; keywords: string[] }> = [
  { category: 'drink', keywords: ['juice', 'soda', 'cola', 'beverage', 'tea', 'coffee', 'milk drink', 'water', '饮料', '茶', '咖啡', '果汁'] },
  { category: 'dairy', keywords: ['milk', 'cheese', 'yogurt', 'cream', 'butter', '牛奶', '奶酪', '酸奶', '芝士'] },
  { category: 'seafood', keywords: ['fish', 'shrimp', 'salmon', 'tuna', 'crab', 'oyster', 'seafood', '鱼', '虾', '蟹', '贝'] },
  { category: 'meat', keywords: ['chicken', 'beef', 'pork', 'egg', 'lamb', 'turkey', 'duck', 'meat', '鸡', '牛肉', '猪肉', '鸡蛋', '鸭'] },
  { category: 'vegetable', keywords: ['broccoli', 'spinach', 'lettuce', 'tomato', 'carrot', 'potato', 'vegetable', 'cabbage', '菜', '西红柿', '土豆', '胡萝卜'] },
  { category: 'fruit', keywords: ['apple', 'banana', 'orange', 'grape', 'berry', 'melon', 'fruit', 'mango', '苹果', '香蕉', '橙', '葡萄', '水果'] },
  { category: 'bean', keywords: ['bean', 'tofu', 'nut', 'almond', 'walnut', 'peanut', 'soy', '豆', '坚果', '花生', '核桃'] },
  { category: 'staple', keywords: ['rice', 'bread', 'noodle', 'pasta', 'wheat', 'oat', 'cereal', 'flour', '米', '面', '馒头', '面包', '燕麦'] },
  { category: 'snack', keywords: ['chocolate', 'cookie', 'candy', 'chip', 'cake', 'ice cream', 'snack', 'biscuit', '巧克力', '饼干', '糖', '蛋糕', '薯片', '零食'] },
  { category: 'fastfood', keywords: ['burger', 'pizza', 'fries', 'fried chicken', 'fast food', '汉堡', '披萨', '炸鸡', '薯条'] },
  { category: 'condiment', keywords: ['sauce', 'soup', 'salt', 'oil', 'vinegar', 'spice', 'seasoning', '酱', '汤', '盐', '调料'] },
];

export function guessFoodCategory(name: string): FoodCategory {
  const lower = name.toLowerCase();
  for (const { category, keywords } of CATEGORY_KEYWORDS) {
    if (keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      return category;
    }
  }
  return 'other';
}
