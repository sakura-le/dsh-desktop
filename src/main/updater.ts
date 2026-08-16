import { app } from 'electron';
import { EventEmitter } from 'node:events';
import { autoUpdater } from 'electron-updater';
import type { UpdateStatus } from '../shared/types';

/**
 * App auto-update wrapper around electron-updater. Auto-download is disabled so
 * the user explicitly triggers download + install from the Updates tab. In
 * development (unpackaged) there is no app-update.yml, so check() reports the
 * `dev` state instead of throwing.
 */
const emitter = new EventEmitter();
let status: UpdateStatus = { state: 'idle' };

function set(patch: Partial<UpdateStatus>): void {
  status = { ...status, ...patch };
  emitter.emit('status', { ...status });
}

// Configure once at module load.
autoUpdater.autoDownload = false;
autoUpdater.autoInstallOnAppQuit = true;

autoUpdater.on('update-available', (info) => set({ state: 'available', version: info.version }));
autoUpdater.on('update-not-available', () => set({ state: 'not-available' }));
autoUpdater.on('download-progress', (p) => set({ state: 'downloading', percent: Math.round(p.percent) }));
autoUpdater.on('update-downloaded', (info) => set({ state: 'downloaded', version: info.version }));
autoUpdater.on('error', (err) => set({ state: 'error', message: err.message }));

export function getUpdateStatus(): UpdateStatus {
  return { ...status };
}

export function onUpdateStatus(cb: (s: UpdateStatus) => void): void {
  emitter.on('status', cb);
}

export async function checkForUpdates(): Promise<void> {
  if (!app.isPackaged) {
    set({ state: 'dev', message: 'Auto-update is available in packaged builds only.' });
    return;
  }
  set({ state: 'checking' });
  try {
    await autoUpdater.checkForUpdates();
  } catch (err) {
    set({ state: 'error', message: err instanceof Error ? err.message : String(err) });
  }
}

export async function downloadUpdate(): Promise<void> {
  set({ state: 'downloading', percent: 0 });
  try {
    await autoUpdater.downloadUpdate();
  } catch (err) {
    set({ state: 'error', message: err instanceof Error ? err.message : String(err) });
  }
}

export function installUpdate(): void {
  autoUpdater.quitAndInstall();
}
