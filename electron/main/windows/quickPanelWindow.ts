import { BrowserWindow, screen } from 'electron';
import path from 'node:path';
import { getPetWindow } from './petWindow';

const PANEL_WIDTH = 380;
const PANEL_HEIGHT = 520;

let quickPanelWindow: BrowserWindow | null = null;

export function getQuickPanelWindow(): BrowserWindow | null {
  return quickPanelWindow;
}

export function isQuickPanelOpen(): boolean {
  return !!quickPanelWindow && !quickPanelWindow.isDestroyed();
}

/** 根据宠物悬浮窗当前位置，计算面板应该出现的位置（优先出现在宠物左侧，屏幕边缘时自动翻转到右侧/上方） */
function computePanelPosition(): { x: number; y: number } {
  const petWin = getPetWindow();
  const display = screen.getPrimaryDisplay();
  const workArea = display.workArea;

  if (!petWin) {
    return { x: workArea.x + workArea.width - PANEL_WIDTH - 20, y: workArea.y + 40 };
  }

  const bounds = petWin.getBounds();
  let x = bounds.x - PANEL_WIDTH - 12;
  let y = bounds.y + bounds.height / 2 - PANEL_HEIGHT / 2;

  // 如果左侧放不下，改到右侧
  if (x < workArea.x) {
    x = bounds.x + bounds.width + 12;
  }
  // 如果右侧也放不下（宠物在屏幕最右且面板超宽），则贴着屏幕右边缘
  if (x + PANEL_WIDTH > workArea.x + workArea.width) {
    x = workArea.x + workArea.width - PANEL_WIDTH - 8;
  }

  // 纵向边界修正
  if (y < workArea.y) y = workArea.y + 8;
  if (y + PANEL_HEIGHT > workArea.y + workArea.height) {
    y = workArea.y + workArea.height - PANEL_HEIGHT - 8;
  }

  return { x: Math.round(x), y: Math.round(y) };
}

export function toggleQuickPanel(loadUrlOrFile: (win: BrowserWindow) => Promise<void> | void) {
  if (isQuickPanelOpen()) {
    closeQuickPanel();
    return;
  }
  openQuickPanel(loadUrlOrFile);
}

export function openQuickPanel(loadUrlOrFile: (win: BrowserWindow) => Promise<void> | void) {
  if (isQuickPanelOpen()) return;

  const { x, y } = computePanelPosition();

  quickPanelWindow = new BrowserWindow({
    width: PANEL_WIDTH,
    height: PANEL_HEIGHT,
    x,
    y,
    frame: false,
    transparent: true,
    hasShadow: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    fullscreenable: false,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  quickPanelWindow.setAlwaysOnTop(true, 'screen-saver');
  quickPanelWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const bootstrap = loadUrlOrFile(quickPanelWindow);
  if (bootstrap instanceof Promise) {
    bootstrap.catch((err) => console.error('加载快捷面板失败', err));
  }

  quickPanelWindow.on('blur', () => {
    // 失焦即关闭，符合"点开即用、点别处即收起"的轻量交互习惯
    closeQuickPanel();
  });

  quickPanelWindow.on('closed', () => {
    quickPanelWindow = null;
  });
}

export function closeQuickPanel() {
  if (quickPanelWindow && !quickPanelWindow.isDestroyed()) {
    quickPanelWindow.close();
  }
  quickPanelWindow = null;
}
