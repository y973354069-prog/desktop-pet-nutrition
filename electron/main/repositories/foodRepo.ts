import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import { BUILTIN_FOODS } from '../data/builtinFoods';
import type { FoodItem, NutrientProfile, FoodCategory } from '@shared/food';

interface FoodRow {
  id: string;
  name: string;
  aliases: string;
  category: string;
  per100: string;
  commonServingGrams: number | null;
  commonServingLabel: string | null;
  isCustom: number;
  source: string;
  createdAt: string;
}

function rowToFood(row: FoodRow): FoodItem {
  return {
    id: row.id,
    name: row.name,
    aliases: JSON.parse(row.aliases),
    category: row.category as FoodCategory,
    per100: JSON.parse(row.per100),
    commonServingGrams: row.commonServingGrams ?? undefined,
    commonServingLabel: row.commonServingLabel ?? undefined,
    isCustom: !!row.isCustom,
    source: row.source as FoodItem['source'],
    createdAt: row.createdAt,
  };
}

/**
 * 首次启动 / 每次启动都会调用：将内置预设数据同步到数据库。
 *
 * 早期版本仅在食物库为空时一次性灌入（ensureBuiltinFoodsSeeded 的旧实现），
 * 这导致后续修正 builtinFoods.ts 源码中的数据（如游离糖标注错误）后，
 * 已经建库的用户完全看不到更新，只能手动删库重建。
 *
 * 现改为"按 name 做 upsert + 清理"的同步策略：
 *   - source='builtin' 且 name 命中源码列表的记录：直接更新 per100/aliases/category 等字段，保留原 id
 *     （避免破坏 food_log_entry 里已经写入的 foodId 关联，虽然营养快照是独立存储的，不受影响）
 *   - 源码列表中数据库里还没有的新食物：插入
 *   - 数据库里存在但源码已经删除/改名的旧 builtin 记录（如"酸奶"拆分为"原味酸奶"/"风味酸奶"后，
 *     旧的"酸奶"记录不会再匹配到任何 name）：予以删除，避免搜索结果出现重复/过时的旧数据。
 *     历史上已写入的 food_log_entry 使用独立的 nutrientsSnapshot 快照展示，不依赖 foodId 反查，
 *     删除这些废弃记录不影响历史记录的正常显示；用户自定义(isCustom=1)或外部导入(source!=builtin)
 *     的记录完全不受影响（清理条件严格限定 source='builtin'）
 */
export function ensureBuiltinFoodsSeeded() {
  const db = getDb();
  const now = new Date().toISOString();

  const existingBuiltins = db
    .prepare(`SELECT id, name FROM food_item WHERE source = 'builtin'`)
    .all() as Array<{ id: string; name: string }>;
  const nameToId = new Map(existingBuiltins.map((row) => [row.name, row.id]));
  const seedNames = new Set(BUILTIN_FOODS.map((seed) => seed.name));

  const insert = db.prepare(
    `INSERT INTO food_item (id, name, aliases, category, per100, commonServingGrams, commonServingLabel, isCustom, source, createdAt)
     VALUES (@id, @name, @aliases, @category, @per100, @commonServingGrams, @commonServingLabel, 0, 'builtin', @createdAt)`
  );
  const update = db.prepare(
    `UPDATE food_item
     SET aliases = @aliases, category = @category, per100 = @per100,
         commonServingGrams = @commonServingGrams, commonServingLabel = @commonServingLabel
     WHERE id = @id`
  );
  const deleteStale = db.prepare(`DELETE FROM food_item WHERE id = ? AND source = 'builtin'`);

  const syncAll = db.transaction(() => {
    for (const seed of BUILTIN_FOODS) {
      const existingId = nameToId.get(seed.name);
      const payload = {
        name: seed.name,
        aliases: JSON.stringify(seed.aliases),
        category: seed.category,
        per100: JSON.stringify(seed.per100),
        commonServingGrams: seed.commonServingGrams ?? null,
        commonServingLabel: seed.commonServingLabel ?? null,
      };

      if (existingId) {
        update.run({ ...payload, id: existingId });
      } else {
        insert.run({ ...payload, id: randomUUID(), createdAt: now });
      }
    }

    // 清理源码中已不存在（改名/删除）的旧 builtin 记录
    for (const { id, name } of existingBuiltins) {
      if (!seedNames.has(name)) {
        deleteStale.run(id);
      }
    }
  });
  syncAll();
}

export function getAllFoods(): FoodItem[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM food_item ORDER BY name').all() as FoodRow[];
  return rows.map(rowToFood);
}

/** 模糊搜索：按名称/别名子串匹配，精确匹配优先排前 */
export function searchFoods(query: string, limit = 20): FoodItem[] {
  const db = getDb();
  const trimmed = query.trim();
  if (!trimmed) {
    const rows = db.prepare('SELECT * FROM food_item ORDER BY name LIMIT ?').all(limit) as FoodRow[];
    return rows.map(rowToFood);
  }

  const rows = db.prepare('SELECT * FROM food_item').all() as FoodRow[];
  const lowerQuery = trimmed.toLowerCase();

  const scored = rows
    .map((row) => {
      const food = rowToFood(row);
      const nameLower = food.name.toLowerCase();
      const aliasLower = food.aliases.map((a) => a.toLowerCase());
      let score = -1;
      if (nameLower === lowerQuery) score = 100;
      else if (nameLower.startsWith(lowerQuery)) score = 80;
      else if (nameLower.includes(lowerQuery)) score = 60;
      else if (aliasLower.some((a) => a === lowerQuery)) score = 70;
      else if (aliasLower.some((a) => a.includes(lowerQuery))) score = 40;
      return { food, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.food);

  return scored;
}

export function createCustomFood(input: {
  name: string;
  aliases?: string[];
  category: FoodCategory;
  per100: NutrientProfile;
  commonServingGrams?: number;
  commonServingLabel?: string;
  source?: FoodItem['source'];
}): FoodItem {
  const db = getDb();
  const food: FoodItem = {
    id: randomUUID(),
    name: input.name,
    aliases: input.aliases ?? [],
    category: input.category,
    per100: input.per100,
    commonServingGrams: input.commonServingGrams,
    commonServingLabel: input.commonServingLabel,
    isCustom: true,
    source: input.source ?? 'user',
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO food_item (id, name, aliases, category, per100, commonServingGrams, commonServingLabel, isCustom, source, createdAt)
     VALUES (@id, @name, @aliases, @category, @per100, @commonServingGrams, @commonServingLabel, 1, @source, @createdAt)`
  ).run({
    id: food.id,
    name: food.name,
    aliases: JSON.stringify(food.aliases),
    category: food.category,
    per100: JSON.stringify(food.per100),
    commonServingGrams: food.commonServingGrams ?? null,
    commonServingLabel: food.commonServingLabel ?? null,
    source: food.source,
    createdAt: food.createdAt,
  });

  return food;
}

export function getFoodById(id: string): FoodItem | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM food_item WHERE id = ?').get(id) as FoodRow | undefined;
  return row ? rowToFood(row) : null;
}

/**
 * 按 (source, externalId) 查找是否已经导入过某条外部数据源的食物，避免重复导入产生冗余数据。
 * externalId 落库时复用 aliases 字段的第一项存储（形如 "__ext:usda:12345"），
 * 不新增数据表结构即可支持幂等导入，保持与既有 schema 的兼容性。
 */
function buildExternalAliasTag(source: string, externalId: string): string {
  return `__ext:${source}:${externalId}`;
}

export function findFoodByExternalId(source: string, externalId: string): FoodItem | null {
  const db = getDb();
  const tag = buildExternalAliasTag(source, externalId);
  const rows = db.prepare('SELECT * FROM food_item WHERE source = ?').all(source) as FoodRow[];
  for (const row of rows) {
    const aliases = JSON.parse(row.aliases) as string[];
    if (aliases.includes(tag)) return rowToFood(row);
  }
  return null;
}

/**
 * 将一条外部数据源（USDA / Open Food Facts）的搜索结果落库为本地食物条目。
 * 若此前已导入过同一条目（相同 source + externalId），直接返回已有记录，不重复插入。
 */
export function importExternalFood(input: {
  source: 'usda' | 'openfoodfacts';
  externalId: string;
  name: string;
  brand?: string;
  category: FoodCategory;
  per100: NutrientProfile;
}): FoodItem {
  const existing = findFoodByExternalId(input.source, input.externalId);
  if (existing) return existing;

  const db = getDb();
  const aliases = [buildExternalAliasTag(input.source, input.externalId)];
  if (input.brand) aliases.push(input.brand);

  const food: FoodItem = {
    id: randomUUID(),
    name: input.name,
    aliases,
    category: input.category,
    per100: input.per100,
    isCustom: true,
    source: input.source,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    `INSERT INTO food_item (id, name, aliases, category, per100, commonServingGrams, commonServingLabel, isCustom, source, createdAt)
     VALUES (@id, @name, @aliases, @category, @per100, NULL, NULL, 1, @source, @createdAt)`
  ).run({
    id: food.id,
    name: food.name,
    aliases: JSON.stringify(food.aliases),
    category: food.category,
    per100: JSON.stringify(food.per100),
    source: food.source,
    createdAt: food.createdAt,
  });

  return food;
}
