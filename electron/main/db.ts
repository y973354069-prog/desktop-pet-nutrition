import Database from 'better-sqlite3';
import { getDbPath } from './paths';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  const db = new Database(getDbPath());
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY,
      heightCm REAL NOT NULL,
      weightKg REAL NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      activityLevel TEXT NOT NULL,
      standardTier TEXT NOT NULL,
      enabledExtraNutrients TEXT NOT NULL DEFAULT '[]',
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS food_item (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      aliases TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL,
      per100 TEXT NOT NULL,
      commonServingGrams REAL,
      commonServingLabel TEXT,
      isCustom INTEGER NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'builtin',
      createdAt TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_food_item_name ON food_item(name);

    CREATE TABLE IF NOT EXISTS food_log_entry (
      id TEXT PRIMARY KEY,
      foodId TEXT NOT NULL,
      foodNameSnapshot TEXT NOT NULL,
      mealType TEXT NOT NULL,
      grams REAL NOT NULL,
      nutrientsSnapshot TEXT NOT NULL,
      loggedAt TEXT NOT NULL,
      logDate TEXT NOT NULL,
      note TEXT,
      fromAi INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_food_log_date ON food_log_entry(logDate);

    CREATE TABLE IF NOT EXISTS installed_pet (
      folderId TEXT PRIMARY KEY,
      folderPath TEXT NOT NULL,
      manifestJson TEXT NOT NULL,
      importedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pet_state (
      id TEXT PRIMARY KEY,
      petFolderId TEXT NOT NULL,
      nickname TEXT NOT NULL,
      mood REAL NOT NULL DEFAULT 80,
      health REAL NOT NULL DEFAULT 80,
      level INTEGER NOT NULL DEFAULT 1,
      streakDays INTEGER NOT NULL DEFAULT 0,
      isActive INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  dbInstance = db;
  return db;
}

export function closeDb() {
  dbInstance?.close();
  dbInstance = null;
}
