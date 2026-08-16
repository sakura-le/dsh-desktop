import { Notification, app, ipcMain } from 'electron';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DSHManager } from '../service/dsh-manager';
import type { ConfigStore } from '../config/store';
import type { HistoryStore } from '../config/history-store';
import type { DSHVersionManager } from '../dsh-version';
import type { BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipc-channels';
import type { AppConfig, HistoryEntry, LogEntry, ServiceState } from '../../shared/types';
import {
  checkForUpdates,
  downloadUpdate,
  getUpdateStatus,
  installUpdate,
  onUpdateStatus,
} from '../updater';

interface HandlerDeps {
  getWindow: () => BrowserWindow | null;
  manager: DSHManager;
  config: ConfigStore;
  history: HistoryStore;
  dshVersion: DSHVersionManager;
}

// Cached bundled theme CSS, read lazily once.
let themeCss: string | null = null;

/**
 * Persist DSH's own theme preference (settings namespace `ui-theme`) through its
 * HTTP settings API, so the change survives restarts — not just the visual DOM.
 */
async function persistDshThemePreference(port: number, preference: 'dark' | 'light'): Promise<void> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/settings.update`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'client-request',
        rpcId: `dsh-desktop-${Date.now()}`,
        method: 'settings.update',
        payload: { ns: 'ui-theme', patch: { preference } },
      }),
    });
    console.log(`[dsh-theme] persisted preference=${preference} status=${res.status}`);
  } catch (err) {
    console.warn('[dsh-theme] failed to persist theme preference:', err);
  }
}

export function registerIpcHandlers({ getWindow, manager, config, history, dshVersion }: HandlerDeps): void {
  // ---- service control -------------------------------------------------
  ipcMain.handle(IPC.serviceStart, () => manager.start());
  ipcMain.handle(IPC.serviceStop, () => manager.stop());
  ipcMain.handle(IPC.serviceRestart, () => manager.restart());
  ipcMain.handle(IPC.serviceGetState, () => manager.getState());
  ipcMain.handle(IPC.serviceGetLogs, () => manager.logs.getAll());

  // ---- window control --------------------------------------------------
  ipcMain.on(IPC.windowMinimize, () => getWindow()?.minimize());
  ipcMain.on(IPC.windowToggleMaximize, () => {
    const w = getWindow();
    if (!w) return;
    if (w.isMaximized()) w.unmaximize();
    else w.maximize();
  });
  ipcMain.on(IPC.windowClose, () => getWindow()?.close());
  ipcMain.on(IPC.windowHide, () => getWindow()?.hide());
  ipcMain.handle(IPC.windowIsMaximized, () => getWindow()?.isMaximized() ?? false);
  ipcMain.on(IPC.windowMoveBy, (_e, dx: number, dy: number) => {
    const w = getWindow();
    if (!w || w.isMaximized()) return;
    const [x, y] = w.getPosition();
    w.setPosition(x + Math.round(dx), y + Math.round(dy));
  });

  // ---- system ----------------------------------------------------------
  ipcMain.handle(IPC.systemGetVersion, () => app.getVersion());
  ipcMain.handle(IPC.systemSetLaunchAtLogin, (_e, enabled: boolean) => {
    if (process.platform === 'linux') return false;
    app.setLoginItemSettings({ openAtLogin: enabled });
    return app.getLoginItemSettings().openAtLogin;
  });
  ipcMain.handle(IPC.systemGetLaunchAtLogin, () => {
    if (process.platform === 'linux') return false;
    return app.getLoginItemSettings().openAtLogin;
  });
  ipcMain.on(IPC.systemNotify, (_e, title: string, body: string) => {
    if (Notification.isSupported()) {
      new Notification({ title, body }).show();
    }
  });

  // ---- config ----------------------------------------------------------
  ipcMain.handle(IPC.configGet, () => config.getAll());
  ipcMain.handle(IPC.configSet, (_e, patch: Partial<AppConfig>) => config.set(patch));
  ipcMain.handle(IPC.configGetThemeCss, () => {
    if (themeCss !== null) return themeCss;
    try {
      const themePath = join(app.getAppPath(), 'resources', 'styles', 'deepseek-theme.css');
      themeCss = readFileSync(themePath, 'utf8');
    } catch (err) {
      console.error('[theme] failed to read deepseek-theme.css:', err);
      themeCss = '';
    }
    return themeCss;
  });

  // ---- auto-update -----------------------------------------------------
  ipcMain.handle(IPC.updaterCheck, () => checkForUpdates());
  ipcMain.handle(IPC.updaterDownload, () => downloadUpdate());
  ipcMain.on(IPC.updaterInstall, () => installUpdate());
  ipcMain.handle(IPC.updaterGetStatus, () => getUpdateStatus());
  onUpdateStatus((status) => {
    getWindow()?.webContents.send(IPC.updaterStatusChanged, status);
  });

  // ---- DSH version management -----------------------------------------
  ipcMain.handle(IPC.dshVersionGet, () => dshVersion.get());
  ipcMain.handle(IPC.dshVersionUpdate, () => dshVersion.update());

  // ---- DSH theme preference persistence -------------------------------
  ipcMain.handle(IPC.dshThemeSet, (_e, preference: 'dark' | 'light') => {
    void persistDshThemePreference(config.getAll().port, preference);
  });

  // ---- history journal -------------------------------------------------
  ipcMain.handle(IPC.historyList, () => history.list());
  ipcMain.handle(
    IPC.historyAdd,
    (_e, entry: { kind: HistoryEntry['kind']; message: string; detail?: string }) => history.add(entry),
  );
  ipcMain.handle(IPC.historyClear, () => history.clear());

  // ---- service events -> renderer --------------------------------------
  manager.on('state', (state: ServiceState) => {
    getWindow()?.webContents.send(IPC.serviceStateChanged, state);
  });
  manager.logs.on('log', (entry: LogEntry) => {
    getWindow()?.webContents.send(IPC.serviceLog, entry);
  });
}
