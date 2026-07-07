import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../../src/shared/ipc';

const api = {
  // 用户资料
  getProfile: () => ipcRenderer.invoke(IPC.PROFILE_GET),
  saveProfile: (input: unknown) => ipcRenderer.invoke(IPC.PROFILE_SAVE, input),
  computeThresholds: (input: unknown) => ipcRenderer.invoke(IPC.PROFILE_COMPUTE_THRESHOLDS, input),

  // 食物
  searchFoods: (query: string) => ipcRenderer.invoke(IPC.FOOD_SEARCH, query),
  getAllFoods: () => ipcRenderer.invoke(IPC.FOOD_GET_ALL),
  createCustomFood: (input: unknown) => ipcRenderer.invoke(IPC.FOOD_CREATE_CUSTOM, input),
  aiAnalyzeFood: (text: string) => ipcRenderer.invoke(IPC.FOOD_AI_ANALYZE, text),
  searchFoodsOnline: (input: unknown) => ipcRenderer.invoke(IPC.FOOD_SEARCH_ONLINE, input),
  importFoodOnline: (input: unknown) => ipcRenderer.invoke(IPC.FOOD_IMPORT_ONLINE, input),

  // 饮食记录
  addLog: (input: unknown) => ipcRenderer.invoke(IPC.LOG_ADD, input),
  removeLog: (id: string) => ipcRenderer.invoke(IPC.LOG_REMOVE, id),
  getLogsByDate: (logDate: string) => ipcRenderer.invoke(IPC.LOG_GET_BY_DATE, logDate),
  getDailySummary: (logDate?: string) => ipcRenderer.invoke(IPC.LOG_GET_DAILY_SUMMARY, logDate),

  // 宠物
  listInstalledPets: () => ipcRenderer.invoke(IPC.PET_LIST_INSTALLED),
  importPetFromFolder: () => ipcRenderer.invoke(IPC.PET_IMPORT_FROM_FOLDER),
  importPetFromZip: () => ipcRenderer.invoke(IPC.PET_IMPORT_FROM_ZIP),
  getActivePetState: () => ipcRenderer.invoke(IPC.PET_GET_ACTIVE_STATE),
  setActivePet: (folderId: string) => ipcRenderer.invoke(IPC.PET_SET_ACTIVE, folderId),
  updatePetNickname: (folderId: string, nickname: string) =>
    ipcRenderer.invoke(IPC.PET_UPDATE_NICKNAME, folderId, nickname),
  deletePet: (folderId: string) => ipcRenderer.invoke(IPC.PET_DELETE, folderId),
  refreshPetStateFromNutrition: () => ipcRenderer.invoke(IPC.PET_REFRESH_STATE_FROM_NUTRITION),

  // 窗口控制
  toggleQuickPanel: () => ipcRenderer.invoke(IPC.WINDOW_TOGGLE_QUICK_PANEL),
  closeQuickPanel: () => ipcRenderer.invoke(IPC.WINDOW_CLOSE_QUICK_PANEL),
  dragPetWindow: (dx: number, dy: number) => ipcRenderer.invoke(IPC.WINDOW_DRAG_PET, dx, dy),

  // 事件订阅
  onNutritionUpdated: (callback: (payload: unknown) => void) => {
    const listener = (_: unknown, payload: unknown) => callback(payload);
    ipcRenderer.on(IPC.EVENT_NUTRITION_UPDATED, listener);
    return () => ipcRenderer.removeListener(IPC.EVENT_NUTRITION_UPDATED, listener);
  },
  onPetStateUpdated: (callback: (payload: unknown) => void) => {
    const listener = (_: unknown, payload: unknown) => callback(payload);
    ipcRenderer.on(IPC.EVENT_PET_STATE_UPDATED, listener);
    return () => ipcRenderer.removeListener(IPC.EVENT_PET_STATE_UPDATED, listener);
  },
};

contextBridge.exposeInMainWorld('petApi', api);

export type PetApi = typeof api;
