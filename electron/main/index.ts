import { app, ipcMain, BrowserWindow } from 'electron';
import path from 'node:path';
import { getDb } from './db';
import { ensureBuiltinFoodsSeeded } from './repositories/foodRepo';
import { registerIpcHandlers, refreshPetStateFromNutrition } from './ipcHandlers';
import { registerPetAssetProtocol } from './petAssetProtocol';
import { createPetWindow, getPetWindow, movePetWindow, savePetWindowPosition } from './windows/petWindow';
import { toggleQuickPanel, closeQuickPanel } from './windows/quickPanelWindow';
import { IPC } from '@shared/ipc';

const isDev = !app.isPackaged;
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';

function loadRendererEntry(win: BrowserWindow, entry: string) {
  if (isDev) {
    return win.loadURL(`${DEV_SERVER_URL}/${entry}`);
  }
  return win.loadFile(path.join(__dirname, `../renderer/${entry}`));
}

function bootstrapWindows() {
  createPetWindow(function () {
    const win = getPetWindow();
    if (win) return loadRendererEntry(win, 'pet-window.html');
  });
}

app.whenReady().then(() => {
  // 初始化数据库与内置数据
  getDb();
  ensureBuiltinFoodsSeeded();

  registerPetAssetProtocol();
  registerIpcHandlers();

  // 窗口控制类 IPC（依赖窗口模块，单独注册在此处，避免循环依赖）
  ipcMain.handle(IPC.WINDOW_TOGGLE_QUICK_PANEL, () => {
    toggleQuickPanel((win) => loadRendererEntry(win, 'quick-panel.html'));
  });

  ipcMain.handle(IPC.WINDOW_CLOSE_QUICK_PANEL, () => {
    closeQuickPanel();
  });

  ipcMain.handle(IPC.WINDOW_DRAG_PET, (_e, dx: number, dy: number) => {
    movePetWindow(dx, dy);
    const win = getPetWindow();
    if (win) {
      const [x, y] = win.getPosition();
      savePetWindowPosition(x, y);
    }
  });

  bootstrapWindows();

  // 启动时先刷新一次宠物心情/健康（若已有资料和宠物）
  refreshPetStateFromNutrition();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      bootstrapWindows();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// 桌面宠物应用无需 Dock 图标常驻交互，但保留默认行为，方便调试期直接看窗口
