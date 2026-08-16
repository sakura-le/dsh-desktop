import { contextBridge, ipcRenderer, webUtils } from 'electron';
import { IPC } from '../shared/ipc-channels';
import type { AppConfig, DSHDesktopAPI, HistoryEntry, LogEntry, ServiceState, UpdateStatus } from '../shared/types';

const api: DSHDesktopAPI = {
  service: {
    start: () => ipcRenderer.invoke(IPC.serviceStart),
    stop: () => ipcRenderer.invoke(IPC.serviceStop),
    restart: () => ipcRenderer.invoke(IPC.serviceRestart),
    getState: () => ipcRenderer.invoke(IPC.serviceGetState),
    getLogs: () => ipcRenderer.invoke(IPC.serviceGetLogs),
    onState: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, state: ServiceState): void => cb(state);
      ipcRenderer.on(IPC.serviceStateChanged, listener);
      return () => ipcRenderer.removeListener(IPC.serviceStateChanged, listener);
    },
    onLog: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, entry: LogEntry): void => cb(entry);
      ipcRenderer.on(IPC.serviceLog, listener);
      return () => ipcRenderer.removeListener(IPC.serviceLog, listener);
    },
  },
  window: {
    minimize: () => ipcRenderer.send(IPC.windowMinimize),
    toggleMaximize: () => ipcRenderer.send(IPC.windowToggleMaximize),
    close: () => ipcRenderer.send(IPC.windowClose),
    hide: () => ipcRenderer.send(IPC.windowHide),
    isMaximized: () => ipcRenderer.invoke(IPC.windowIsMaximized),
    onMaximizeChange: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, maximized: boolean): void => cb(maximized);
      ipcRenderer.on(IPC.windowMaximizedChanged, listener);
      return () => ipcRenderer.removeListener(IPC.windowMaximizedChanged, listener);
    },
    moveBy: (dx: number, dy: number) => ipcRenderer.send(IPC.windowMoveBy, dx, dy),
  },
  system: {
    getVersion: () => ipcRenderer.invoke(IPC.systemGetVersion),
    setLaunchAtLogin: (enabled: boolean) => ipcRenderer.invoke(IPC.systemSetLaunchAtLogin, enabled),
    getLaunchAtLogin: () => ipcRenderer.invoke(IPC.systemGetLaunchAtLogin),
    showNotification: (title: string, body: string) => ipcRenderer.send(IPC.systemNotify, title, body),
    getThemeCss: () => ipcRenderer.invoke(IPC.configGetThemeCss),
    platform: process.platform,
    getPathForFile: (file: File) => webUtils.getPathForFile(file),
    onCommandPalette: (cb) => {
      const listener = (): void => cb();
      ipcRenderer.on(IPC.shortcutCommandPalette, listener);
      return () => ipcRenderer.removeListener(IPC.shortcutCommandPalette, listener);
    },
  },
  history: {
    list: () => ipcRenderer.invoke(IPC.historyList),
    add: (entry: { kind: HistoryEntry['kind']; message: string; detail?: string }) =>
      ipcRenderer.invoke(IPC.historyAdd, entry),
    clear: () => ipcRenderer.invoke(IPC.historyClear),
  },
  updater: {
    check: () => ipcRenderer.invoke(IPC.updaterCheck),
    download: () => ipcRenderer.invoke(IPC.updaterDownload),
    install: () => ipcRenderer.send(IPC.updaterInstall),
    getStatus: () => ipcRenderer.invoke(IPC.updaterGetStatus),
    onStatus: (cb) => {
      const listener = (_e: Electron.IpcRendererEvent, status: UpdateStatus): void => cb(status);
      ipcRenderer.on(IPC.updaterStatusChanged, listener);
      return () => ipcRenderer.removeListener(IPC.updaterStatusChanged, listener);
    },
  },
  dshVersion: {
    get: () => ipcRenderer.invoke(IPC.dshVersionGet),
    update: () => ipcRenderer.invoke(IPC.dshVersionUpdate),
  },
  dshTheme: {
    set: (preference: 'dark' | 'light') => ipcRenderer.invoke(IPC.dshThemeSet, preference),
  },
  config: {
    get: () => ipcRenderer.invoke(IPC.configGet),
    set: (patch: Partial<AppConfig>) => ipcRenderer.invoke(IPC.configSet, patch),
  },
};

contextBridge.exposeInMainWorld('dsh', api);
