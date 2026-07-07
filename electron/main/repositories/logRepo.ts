import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import type { FoodLogEntry, MealType, NutrientProfile } from '@shared/food';
import { NUTRIENT_ORDER } from '@shared/nutrients';
import { getFoodById } from './foodRepo';

interface LogRow {
  id: string;
  foodId: string;
  foodNameSnapshot: string;
  mealType: string;
  grams: number;
  nutrientsSnapshot: string;
  loggedAt: string;
  logDate: string;
  note: string | null;
  fromAi: number;
}

function rowToEntry(row: LogRow): FoodLogEntry {
  return {
    id: row.id,
    foodId: row.foodId,
    foodNameSnapshot: row.foodNameSnapshot,
    mealType: row.mealType as MealType,
    grams: row.grams,
    nutrientsSnapshot: JSON.parse(row.nutrientsSnapshot),
    loggedAt: row.loggedAt,
    logDate: row.logDate,
    note: row.note ?? undefined,
    fromAi: !!row.fromAi,
  };
}

export interface AddLogInput {
  foodId?: string;
  foodName: string;
  mealType: MealType;
  grams: number;
  /** 若提供则直接使用该营养快照（如 AI 分析结果），否则从 foodId 对应的食物按 grams 计算 */
  nutrientsOverride?: NutrientProfile;
  fromAi?: boolean;
  note?: string;
  logDate?: string; // 默认今天
}

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addLogEntry(input: AddLogInput): FoodLogEntry {
  const db = getDb();
  let nutrients: NutrientProfile;

  if (input.nutrientsOverride) {
    nutrients = input.nutrientsOverride;
  } else if (input.foodId) {
    const food = getFoodById(input.foodId);
    if (!food) throw new Error(`未找到食物 ID: ${input.foodId}`);
    const ratio = input.grams / 100;
    nutrients = {};
    for (const key of NUTRIENT_ORDER) {
      const v = food.per100[key];
      if (v !== undefined) {
        nutrients[key] = Math.round(v * ratio * 10) / 10;
      }
    }
  } else {
    throw new Error('必须提供 foodId 或 nutrientsOverride');
  }

  const entry: FoodLogEntry = {
    id: randomUUID(),
    foodId: input.foodId ?? 'custom',
    foodNameSnapshot: input.foodName,
    mealType: input.mealType,
    grams: input.grams,
    nutrientsSnapshot: nutrients,
    loggedAt: new Date().toISOString(),
    logDate: input.logDate ?? todayStr(),
    note: input.note,
    fromAi: input.fromAi ?? false,
  };

  db.prepare(
    `INSERT INTO food_log_entry (id, foodId, foodNameSnapshot, mealType, grams, nutrientsSnapshot, loggedAt, logDate, note, fromAi)
     VALUES (@id, @foodId, @foodNameSnapshot, @mealType, @grams, @nutrientsSnapshot, @loggedAt, @logDate, @note, @fromAi)`
  ).run({
    ...entry,
    nutrientsSnapshot: JSON.stringify(entry.nutrientsSnapshot),
    note: entry.note ?? null,
    fromAi: entry.fromAi ? 1 : 0,
  });

  return entry;
}

export function removeLogEntry(id: string): void {
  const db = getDb();
  db.prepare('DELETE FROM food_log_entry WHERE id = ?').run(id);
}

export function getLogsByDate(logDate: string): FoodLogEntry[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM food_log_entry WHERE logDate = ? ORDER BY loggedAt')
    .all(logDate) as LogRow[];
  return rows.map(rowToEntry);
}

export interface DailySummary {
  logDate: string;
  totals: NutrientProfile;
  entries: FoodLogEntry[];
}

export function getDailySummary(logDate: string): DailySummary {
  const entries = getLogsByDate(logDate);
  const totals: NutrientProfile = {};

  for (const entry of entries) {
    for (const key of NUTRIENT_ORDER) {
      const v = entry.nutrientsSnapshot[key];
      if (v !== undefined) {
        totals[key] = Math.round(((totals[key] ?? 0) + v) * 10) / 10;
      }
    }
  }

  return { logDate, totals, entries };
}
