/**
 * 渲染进程 <-> 主进程 IPC 通道名称与负载类型约定
 * 统一维护，避免字符串硬编码散落各处
 */

export const IPC = {
  // 用户资料
  PROFILE_GET: 'profile:get',
  PROFILE_SAVE: 'profile:save',
  PROFILE_COMPUTE_THRESHOLDS: 'profile:computeThresholds',

  // 食物库
  FOOD_SEARCH: 'food:search',
  FOOD_GET_ALL: 'food:getAll',
  FOOD_CREATE_CUSTOM: 'food:createCustom',
  FOOD_AI_ANALYZE: 'food:aiAnalyze',
  // 开放数据源（USDA FoodData Central / Open Food Facts）在线搜索与导入
  FOOD_SEARCH_ONLINE: 'food:searchOnline',
  FOOD_IMPORT_ONLINE: 'food:importOnline',

  // 饮食记录
  LOG_ADD: 'log:add',
  LOG_REMOVE: 'log:remove',
  LOG_GET_BY_DATE: 'log:getByDate',
  LOG_GET_DAILY_SUMMARY: 'log:getDailySummary',

  // 宠物
  PET_LIST_INSTALLED: 'pet:listInstalled',
  PET_IMPORT_FROM_FOLDER: 'pet:importFromFolder',
  PET_IMPORT_FROM_ZIP: 'pet:importFromZip',
  PET_GET_ACTIVE_STATE: 'pet:getActiveState',
  PET_SET_ACTIVE: 'pet:setActive',
  PET_UPDATE_NICKNAME: 'pet:updateNickname',
  PET_DELETE: 'pet:delete',
  PET_REFRESH_STATE_FROM_NUTRITION: 'pet:refreshStateFromNutrition',

  // 窗口控制
  WINDOW_TOGGLE_QUICK_PANEL: 'window:toggleQuickPanel',
  WINDOW_DRAG_PET: 'window:dragPet',
  WINDOW_OPEN_SETTINGS: 'window:openSettings',
  WINDOW_CLOSE_QUICK_PANEL: 'window:closeQuickPanel',

  // 事件（主进程 -> 渲染进程 推送）
  EVENT_NUTRITION_UPDATED: 'event:nutritionUpdated',
  EVENT_PET_STATE_UPDATED: 'event:petStateUpdated',
} as const;

export type IpcChannel = (typeof IPC)[keyof typeof IPC];
