/**
 * AI 文字分析食物成分 —— 接口预留实现
 *
 * 当前版本：基于规则的"伪 AI"实现——
 *   1. 对输入文本分词，与本地食物库做模糊匹配，命中的食物计入结果；
 *   2. 尝试从文本中提取"数量词/克数"信息估算食用量，未提取到则使用食物的常见单份重量兜底；
 *   3. 未来若要接入真实大模型，只需要替换 analyzeFoodText 的函数体，
 *      对外的 AiFoodAnalysisRequest/Response 契约保持不变，渲染进程无需任何改动。
 */
import type { AiFoodAnalysisResponse, AiFoodAnalysisResultItem } from '@shared/food';
import { searchFoods } from '../repositories/foodRepo';

/** 从文本片段中提取克数，比如"200g牛肉" "一碗米饭" "两个鸡蛋" */
function extractGrams(segment: string, fallbackGrams: number): number {
  const gramMatch = segment.match(/(\d+(?:\.\d+)?)\s*(g|克|ml|毫升)/i);
  if (gramMatch) {
    return parseFloat(gramMatch[1]);
  }

  const countMatch = segment.match(/([一二两三四五六七八九十\d]+)\s*(个|只|块|片|碗|杯|根|颗)/);
  if (countMatch) {
    const chineseNumMap: Record<string, number> = {
      一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10,
    };
    const raw = countMatch[1];
    const count = chineseNumMap[raw] ?? parseInt(raw, 10) ?? 1;
    return fallbackGrams * count;
  }

  return fallbackGrams;
}

/** 简单分词：按常见分隔符/连接词切分候选食物短语 */
function splitCandidateSegments(text: string): string[] {
  return text
    .split(/[，,、\n。；;+和跟以及]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function analyzeFoodText(text: string): AiFoodAnalysisResponse {
  const segments = splitCandidateSegments(text);
  const items: AiFoodAnalysisResultItem[] = [];
  const matchedFoodIds = new Set<string>();

  for (const segment of segments) {
    const matches = searchFoods(segment, 3);
    if (matches.length === 0) continue;

    const best = matches[0];
    if (matchedFoodIds.has(best.id)) continue;
    matchedFoodIds.add(best.id);

    const fallbackGrams = best.commonServingGrams ?? 100;
    const grams = extractGrams(segment, fallbackGrams);
    const ratio = grams / 100;

    const nutrients: AiFoodAnalysisResultItem['nutrients'] = {};
    for (const [key, value] of Object.entries(best.per100)) {
      nutrients[key as keyof typeof nutrients] = Math.round((value ?? 0) * ratio * 10) / 10;
    }

    items.push({
      name: best.name,
      estimatedGrams: grams,
      nutrients,
      confidence: segment.length <= 6 ? 0.8 : 0.6,
    });
  }

  return { items, raw: text };
}
