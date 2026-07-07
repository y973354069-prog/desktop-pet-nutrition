import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import type { UserProfile } from '@shared/profile';

const PROFILE_ID = 'singleton'; // 单机单用户，固定一条记录

interface ProfileRow {
  id: string;
  heightCm: number;
  weightKg: number;
  age: number;
  gender: string;
  activityLevel: string;
  standardTier: string;
  enabledExtraNutrients: string;
  createdAt: string;
  updatedAt: string;
}

function rowToProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    heightCm: row.heightCm,
    weightKg: row.weightKg,
    age: row.age,
    gender: row.gender as UserProfile['gender'],
    activityLevel: row.activityLevel as UserProfile['activityLevel'],
    standardTier: row.standardTier as UserProfile['standardTier'],
    enabledExtraNutrients: JSON.parse(row.enabledExtraNutrients),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function getProfile(): UserProfile | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM user_profile WHERE id = ?').get(PROFILE_ID) as
    | ProfileRow
    | undefined;
  return row ? rowToProfile(row) : null;
}

export function saveProfile(
  input: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>
): UserProfile {
  const db = getDb();
  const existing = getProfile();
  const now = new Date().toISOString();

  const record: UserProfile = {
    id: PROFILE_ID,
    ...input,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  db.prepare(
    `INSERT INTO user_profile (id, heightCm, weightKg, age, gender, activityLevel, standardTier, enabledExtraNutrients, createdAt, updatedAt)
     VALUES (@id, @heightCm, @weightKg, @age, @gender, @activityLevel, @standardTier, @enabledExtraNutrients, @createdAt, @updatedAt)
     ON CONFLICT(id) DO UPDATE SET
       heightCm=excluded.heightCm,
       weightKg=excluded.weightKg,
       age=excluded.age,
       gender=excluded.gender,
       activityLevel=excluded.activityLevel,
       standardTier=excluded.standardTier,
       enabledExtraNutrients=excluded.enabledExtraNutrients,
       updatedAt=excluded.updatedAt`
  ).run({
    ...record,
    enabledExtraNutrients: JSON.stringify(record.enabledExtraNutrients),
  });

  return record;
}

// 避免未使用的 randomUUID import 告警（保留以备将来多用户场景切换为独立 id 生成）
void randomUUID;
