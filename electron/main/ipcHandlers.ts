import { ipcMain, dialog, BrowserWindow } from 'electron';
import { IPC } from '@shared/ipc';
import type { UserProfile } from '@shared/profile';
import type { MealType, NutrientProfile } from '@shared/food';
import { getProfile, saveProfile } from './repositories/profileRepo';
import { searchFoods, getAllFoods, createCustomFood, importExternalFood } from './repositories/foodRepo';
import { analyzeFoodText } from './services/aiFoodAnalyzer';
import { searchExternalFoods, getExternalFoodDetail } from './services/externalFoodSources';
import { guessFoodCategory } from './services/externalFoodSources/categoryGuesser';
import type { ExternalFoodImportRequest, ExternalFoodSearchRequest } from '@shared/food';
import { addLogEntry, removeLogEntry, getLogsByDate, getDailySummary } from './repositories/logRepo';
import {
  listInstalledPets,
  upsertInstalledPet,
  ensurePetState,
  setActivePet,
  getActivePetState,
  updatePetNickname,
  deleteInstalledPet,
  updatePetMoodHealth,
} from './repositories/petRepo';
import { importPetFromFolder, importPetFromZip, scanPetsDirectory } from './services/petImportService';
import { computeDailyThresholds } from '@shared/thresholdEngine';
import { computeMoodAndHealth } from './services/petMoodService';
import { NUTRIENT_ORDER, NUTRIENT_DEFINITIONS } from '@shared/nutrients';
import { getUserPetsDir, getBuiltinPetsDir } from './paths';
import fs from 'node:fs';

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 广播事件到所有窗口 */
function broadcast(channel: string, payload: unknown) {
  for (const win of BrowserWindow.getAllWindows()) {
    win.webContents.send(channel, payload);
  }
}

/** 记录发生变化后，重新计算宠物心情/健康并广播 */
function refreshPetStateFromNutrition() {
  const profile = getProfile();
  const activeState = getActivePetState();
  if (!profile || !activeState) return;

  const thresholds = computeDailyThresholds(profile);
  const { totals } = getDailySummary(todayStr());
  const enabledIds = NUTRIENT_ORDER.filter((id) => {
    const def = NUTRIENT_DEFINITIONS[id];
    if (def.category === 'core') return true;
    return profile.enabledExtraNutrients.includes(id);
  });

  const result = computeMoodAndHealth(
    totals,
    thresholds,
    enabledIds,
    activeState.mood,
    activeState.health
  );

  const streakDelta = result.isDayFullyOnTrack ? 0 : 0; // streak 天级结算在每日切换时处理，这里只更新即时心情健康
  const newState = updatePetMoodHealth(activeState.petFolderId, result.mood, result.health, streakDelta);
  broadcast(IPC.EVENT_PET_STATE_UPDATED, newState);
}

export function registerIpcHandlers() {
  // ---------- 用户资料 ----------
  ipcMain.handle(IPC.PROFILE_GET, () => {
    return getProfile();
  });

  ipcMain.handle(IPC.PROFILE_SAVE, (_e, input: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
    const saved = saveProfile(input);
    refreshPetStateFromNutrition();
    return saved;
  });

  ipcMain.handle(IPC.PROFILE_COMPUTE_THRESHOLDS, (_e, input: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
    return computeDailyThresholds(input);
  });

  // ---------- 食物库 ----------
  ipcMain.handle(IPC.FOOD_SEARCH, (_e, query: string) => {
    return searchFoods(query);
  });

  ipcMain.handle(IPC.FOOD_GET_ALL, () => {
    return getAllFoods();
  });

  ipcMain.handle(IPC.FOOD_CREATE_CUSTOM, (_e, input: Parameters<typeof createCustomFood>[0]) => {
    return createCustomFood(input);
  });

  ipcMain.handle(IPC.FOOD_AI_ANALYZE, (_e, text: string) => {
    return analyzeFoodText(text);
  });

  // 在线搜索开放数据源（USDA FoodData Central + Open Food Facts），不落库，仅供预览选择
  ipcMain.handle(IPC.FOOD_SEARCH_ONLINE, async (_e, req: ExternalFoodSearchRequest) => {
    try {
      return await searchExternalFoods(req.query, req.sources, req.limit);
    } catch (err) {
      return { items: [], errors: { usda: err instanceof Error ? err.message : String(err) } };
    }
  });

  // 用户从在线搜索结果里选中一条，导入落库为本地食物条目（幂等：同一条目重复导入直接复用）
  ipcMain.handle(IPC.FOOD_IMPORT_ONLINE, async (_e, req: ExternalFoodImportRequest) => {
    let per100 = req.per100;
    let name = req.name;

    if (!per100 || Object.keys(per100).length === 0) {
      const detail = await getExternalFoodDetail(req.source, req.externalId);
      per100 = detail.per100;
      name = name ?? detail.name;
    }

    return importExternalFood({
      source: req.source,
      externalId: req.externalId,
      name: name ?? '未命名食物',
      category: req.category ?? guessFoodCategory(name ?? ''),
      per100: per100 ?? {},
    });
  });

  // ---------- 饮食记录 ----------
  ipcMain.handle(
    IPC.LOG_ADD,
    (
      _e,
      input: {
        foodId?: string;
        foodName: string;
        mealType: MealType;
        grams: number;
        nutrientsOverride?: NutrientProfile;
        fromAi?: boolean;
        note?: string;
      }
    ) => {
      const entry = addLogEntry(input);
      refreshPetStateFromNutrition();
      broadcast(IPC.EVENT_NUTRITION_UPDATED, getDailySummary(todayStr()));
      return entry;
    }
  );

  ipcMain.handle(IPC.LOG_REMOVE, (_e, id: string) => {
    removeLogEntry(id);
    refreshPetStateFromNutrition();
    broadcast(IPC.EVENT_NUTRITION_UPDATED, getDailySummary(todayStr()));
  });

  ipcMain.handle(IPC.LOG_GET_BY_DATE, (_e, logDate: string) => {
    return getLogsByDate(logDate);
  });

  ipcMain.handle(IPC.LOG_GET_DAILY_SUMMARY, (_e, logDate?: string) => {
    return getDailySummary(logDate ?? todayStr());
  });

  // ---------- 宠物 ----------
  ipcMain.handle(IPC.PET_LIST_INSTALLED, () => {
    // 每次列出前重新扫描一遍磁盘目录，确保用户手动拖文件进目录也能被发现
    const userPetsDir = getUserPetsDir();
    const builtinPetsDir = getBuiltinPetsDir();

    const userPets = scanPetsDirectory(userPetsDir);
    const builtinPets = fs.existsSync(builtinPetsDir) ? scanPetsDirectory(builtinPetsDir) : [];

    for (const p of [...builtinPets, ...userPets]) {
      upsertInstalledPet(p.folderId, p.folderPath, p.manifest);
      ensurePetState(p.folderId, p.manifest.displayName);
    }

    const installed = listInstalledPets();
    const activeState = getActivePetState();

    // 若还没有激活的宠物，且有安装的宠物，默认激活第一个
    if (!activeState && installed.length > 0) {
      setActivePet(installed[0].folderId);
    }

    return installed.map((p) => ({
      folderId: p.folderId,
      folderPath: p.folderPath,
      manifest: p.manifest,
      spritesheetUrl: `pet-asset://${encodeURIComponent(p.folderId)}/${encodeURIComponent(
        p.manifest.spritesheetPath
      )}`,
    }));
  });

  ipcMain.handle(IPC.PET_IMPORT_FROM_FOLDER, async () => {
    const result = await dialog.showOpenDialog({
      title: '选择宠物素材文件夹',
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const sourceFolder = result.filePaths[0];
    const targetDir = getUserPetsDir();
    try {
      const imported = importPetFromFolder(sourceFolder, targetDir);
      upsertInstalledPet(imported.folderId, imported.folderPath, imported.manifest);
      ensurePetState(imported.folderId, imported.manifest.displayName);
      return { ok: true as const, ...imported };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) };
    }
  });

  // 一键导入社区分发的 .zip 宠物包（下载即导入，无需手动解压）
  ipcMain.handle(IPC.PET_IMPORT_FROM_ZIP, async () => {
    const result = await dialog.showOpenDialog({
      title: '选择宠物素材压缩包（.zip）',
      properties: ['openFile'],
      filters: [{ name: 'Pet Package', extensions: ['zip'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return null;

    const zipFilePath = result.filePaths[0];
    const targetDir = getUserPetsDir();
    try {
      const imported = importPetFromZip(zipFilePath, targetDir);
      upsertInstalledPet(imported.folderId, imported.folderPath, imported.manifest);
      ensurePetState(imported.folderId, imported.manifest.displayName);
      return { ok: true as const, ...imported };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) };
    }
  });

  ipcMain.handle(IPC.PET_GET_ACTIVE_STATE, () => {
    return getActivePetState();
  });

  ipcMain.handle(IPC.PET_SET_ACTIVE, (_e, folderId: string) => {
    setActivePet(folderId);
    const state = getActivePetState();
    broadcast(IPC.EVENT_PET_STATE_UPDATED, state);
    return state;
  });

  ipcMain.handle(IPC.PET_UPDATE_NICKNAME, (_e, folderId: string, nickname: string) => {
    updatePetNickname(folderId, nickname);
  });

  ipcMain.handle(IPC.PET_DELETE, (_e, folderId: string) => {
    const installed = listInstalledPets().find((p) => p.folderId === folderId);
    if (installed && fs.existsSync(installed.folderPath)) {
      // 仅删除用户目录下的宠物，内置宠物不允许物理删除
      if (installed.folderPath.startsWith(getUserPetsDir())) {
        fs.rmSync(installed.folderPath, { recursive: true, force: true });
      }
    }
    deleteInstalledPet(folderId);
  });

  ipcMain.handle(IPC.PET_REFRESH_STATE_FROM_NUTRITION, () => {
    refreshPetStateFromNutrition();
    return getActivePetState();
  });
}

export { refreshPetStateFromNutrition };
