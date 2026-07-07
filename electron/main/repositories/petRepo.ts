import { randomUUID } from 'node:crypto';
import { getDb } from '../db';
import type { PetManifest, PetState } from '@shared/pet';

interface InstalledPetRow {
  folderId: string;
  folderPath: string;
  manifestJson: string;
  importedAt: string;
}

interface PetStateRow {
  id: string;
  petFolderId: string;
  nickname: string;
  mood: number;
  health: number;
  level: number;
  streakDays: number;
  isActive: number;
  createdAt: string;
  updatedAt: string;
}

function rowToState(row: PetStateRow): PetState {
  return {
    id: row.id,
    petFolderId: row.petFolderId,
    nickname: row.nickname,
    mood: row.mood,
    health: row.health,
    level: row.level,
    streakDays: row.streakDays,
    isActive: !!row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function upsertInstalledPet(folderId: string, folderPath: string, manifest: PetManifest) {
  const db = getDb();
  db.prepare(
    `INSERT INTO installed_pet (folderId, folderPath, manifestJson, importedAt)
     VALUES (@folderId, @folderPath, @manifestJson, @importedAt)
     ON CONFLICT(folderId) DO UPDATE SET
       folderPath=excluded.folderPath,
       manifestJson=excluded.manifestJson`
  ).run({
    folderId,
    folderPath,
    manifestJson: JSON.stringify(manifest),
    importedAt: new Date().toISOString(),
  });
}

export function listInstalledPets(): Array<{ folderId: string; folderPath: string; manifest: PetManifest }> {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM installed_pet').all() as InstalledPetRow[];
  return rows.map((row) => ({
    folderId: row.folderId,
    folderPath: row.folderPath,
    manifest: JSON.parse(row.manifestJson),
  }));
}

export function deleteInstalledPet(folderId: string) {
  const db = getDb();
  db.prepare('DELETE FROM installed_pet WHERE folderId = ?').run(folderId);
  db.prepare('DELETE FROM pet_state WHERE petFolderId = ?').run(folderId);
}

export function ensurePetState(petFolderId: string, nickname: string): PetState {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM pet_state WHERE petFolderId = ?')
    .get(petFolderId) as PetStateRow | undefined;
  if (existing) return rowToState(existing);

  const now = new Date().toISOString();
  const state: PetState = {
    id: randomUUID(),
    petFolderId,
    nickname,
    mood: 80,
    health: 80,
    level: 1,
    streakDays: 0,
    isActive: false,
    createdAt: now,
    updatedAt: now,
  };

  db.prepare(
    `INSERT INTO pet_state (id, petFolderId, nickname, mood, health, level, streakDays, isActive, createdAt, updatedAt)
     VALUES (@id, @petFolderId, @nickname, @mood, @health, @level, @streakDays, @isActive, @createdAt, @updatedAt)`
  ).run({ ...state, isActive: state.isActive ? 1 : 0 });

  return state;
}

export function setActivePet(petFolderId: string) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare('UPDATE pet_state SET isActive = 0').run();
    db.prepare('UPDATE pet_state SET isActive = 1, updatedAt = ? WHERE petFolderId = ?').run(
      new Date().toISOString(),
      petFolderId
    );
  });
  tx();
}

export function getActivePetState(): PetState | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM pet_state WHERE isActive = 1').get() as PetStateRow | undefined;
  return row ? rowToState(row) : null;
}

export function updatePetNickname(petFolderId: string, nickname: string) {
  const db = getDb();
  db.prepare('UPDATE pet_state SET nickname = ?, updatedAt = ? WHERE petFolderId = ?').run(
    nickname,
    new Date().toISOString(),
    petFolderId
  );
}

export function updatePetMoodHealth(
  petFolderId: string,
  mood: number,
  health: number,
  streakDelta: number
): PetState {
  const db = getDb();
  const current = db
    .prepare('SELECT * FROM pet_state WHERE petFolderId = ?')
    .get(petFolderId) as PetStateRow | undefined;
  if (!current) throw new Error('宠物状态不存在');

  const newStreak = Math.max(0, current.streakDays + streakDelta);
  const newLevel = Math.max(1, Math.floor(newStreak / 7) + 1);
  const clampedMood = Math.min(100, Math.max(0, mood));
  const clampedHealth = Math.min(100, Math.max(0, health));

  db.prepare(
    `UPDATE pet_state SET mood = ?, health = ?, streakDays = ?, level = ?, updatedAt = ? WHERE petFolderId = ?`
  ).run(clampedMood, clampedHealth, newStreak, newLevel, new Date().toISOString(), petFolderId);

  return rowToState({
    ...current,
    mood: clampedMood,
    health: clampedHealth,
    streakDays: newStreak,
    level: newLevel,
  });
}
