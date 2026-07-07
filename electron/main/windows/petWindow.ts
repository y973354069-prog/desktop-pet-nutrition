import { BrowserWindow, screen } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { getUserDataDir } from '../paths';

// 窗口尺寸必须与宠物内容的实际显示尺寸完全一致（不能留多余空白），
// 否则雪碧图裁切区域之外的空白会在某些渲染路径下露出相邻帧内容，造成"滑动播放"的视觉错误。
export const PET_WINDOW_SIZE = 128;
const POSITION_FILE = () => path.join(getUserDataDir(), 'pet-window-position.json');

let petWindow: BrowserWindow | null = null;

function loadSavedPosition(): { x: number; y: number } | null {
  try {
    const raw = fs.readFileSync(POSITION_FILE(), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function savePetWindowPosition(x: number, y: number) {
  try {
    fs.writeFileSync(POSITION_FILE(), JSON.stringify({ x, y }), 'utf-8');
  } catch (err) {
    console.error('保存宠物窗口位置失败', err);
  }
}

export function getPetWindow(): BrowserWindow | null {
  return petWindow;
}

export function createPetWindow(loadUrlOrFile: () => Promise<void> | void): BrowserWindow {
  const display = screen.getPrimaryDisplay();
  const saved = loadSavedPosition();
  const debugCenter = process.env.PET_DEBUG_CENTER === '1';
  const x = debugCenter
    ? Math.round(display.workArea.x + display.workArea.width / 2 - PET_WINDOW_SIZE / 2)
    : saved?.x ?? display.workArea.width - PET_WINDOW_SIZE - 40;
  const y = debugCenter
    ? Math.round(display.workArea.y + display.workArea.height / 2 - PET_WINDOW_SIZE / 2)
    : saved?.y ?? display.workArea.height - PET_WINDOW_SIZE - 40;

  petWindow = new BrowserWindow({
    width: PET_WINDOW_SIZE,
    height: PET_WINDOW_SIZE,
    x,
    y,
    frame: false,
    transparent: true,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: true,
    fullscreenable: false,
    minimizable: false,
    maximizable: false,
    focusable: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  petWindow.setAlwaysOnTop(true, 'floating');
  petWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const bootstrap = loadUrlOrFile();
  if (bootstrap instanceof Promise) {
    bootstrap.catch((err) => console.error('加载宠物窗口失败', err));
  }

  petWindow.on('closed', () => {
    petWindow = null;
  });

  if (process.env.PET_DEBUG_CAPTURE === '1') {
    const dir = process.env.PET_DEBUG_CAPTURE_DIR || '/tmp/pet-debug-capture';
    fs.mkdirSync(dir, { recursive: true });
    let i = 0;
    const timer = setInterval(async () => {
      if (!petWindow) {
        clearInterval(timer);
        return;
      }
      i += 1;
      try {
        const image = await petWindow.webContents.capturePage();
        fs.writeFileSync(path.join(dir, `frame-${String(i).padStart(3, '0')}.png`), image.toPNG());
      } catch (err) {
        console.error('调试截图失败', err);
      }
      if (i >= 20) clearInterval(timer);
    }, 300);
  }

  return petWindow;
}

export function movePetWindow(dx: number, dy: number) {
  if (!petWindow) return;
  const [x, y] = petWindow.getPosition();
  const newX = x + dx;
  const newY = y + dy;
  petWindow.setPosition(newX, newY);
}

export function getPetWindowBounds() {
  return petWindow?.getBounds() ?? null;
}
