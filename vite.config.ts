import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';
import { spawn } from 'node:child_process';
import path from 'node:path';

/** 保证开发模式下用真正的 electron 可执行文件来启动主进程，而不是被普通 node 执行 */
function startElectron() {
  const electronPath = require('electron') as unknown as string;
  // 当前终端环境可能带有 ELECTRON_RUN_AS_NODE=1（例如某些 Agent/CI 沙箱环境的默认设置），
  // 这会导致 electron 二进制退化为纯 Node 运行时，从而访问不到 app/BrowserWindow 等模块，必须显式清除。
  const { ELECTRON_RUN_AS_NODE, ...restEnv } = process.env;
  void ELECTRON_RUN_AS_NODE;
  const proc = spawn(electronPath, ['.'], {
    stdio: 'inherit',
    env: { ...restEnv, NODE_ENV: 'development' },
  });
  proc.on('close', () => process.exit());
  return proc;
}

let electronProcess: ReturnType<typeof spawn> | null = null;

export default defineConfig({
  plugins: [
    react(),
    electron([
      {
        entry: 'electron/main/index.ts',
        vite: {
          build: {
            outDir: 'dist-electron/main',
            rollupOptions: {
              external: ['better-sqlite3'],
            },
          },
          resolve: {
            alias: {
              '@shared': path.resolve(__dirname, 'src/shared'),
            },
          },
        },
        onstart(args) {
          if (electronProcess) {
            electronProcess.removeAllListeners();
            electronProcess.kill();
          }
          electronProcess = startElectron();
          void args;
        },
      },
      {
        entry: 'electron/preload/index.ts',
        vite: {
          build: {
            outDir: 'dist-electron/preload',
            rollupOptions: {
              external: ['better-sqlite3'],
            },
          },
          resolve: {
            alias: {
              '@shared': path.resolve(__dirname, 'src/shared'),
            },
          },
        },
        onstart(args) {
          // preload 变化时通知渲染进程重新加载即可，不需要重启 electron 主进程
          args.reload();
        },
      },
    ]),
    renderer(),
  ],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        'main-app': path.resolve(__dirname, 'main-app.html'),
        'pet-window': path.resolve(__dirname, 'pet-window.html'),
        'quick-panel': path.resolve(__dirname, 'quick-panel.html'),
      },
    },
  },
  server: {
    port: 5173,
  },
});
