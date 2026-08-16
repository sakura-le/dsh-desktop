import { globalShortcut } from 'electron';
import type { BrowserWindow } from 'electron';
import { IPC } from '../shared/ipc-channels';

interface Deps {
  getWindow: () => BrowserWindow | null;
  restartDSH: () => void;
}

/**
 * System-wide global shortcuts. Only genuinely "global" actions are registered
 * here; in-app bindings (tabs, sidebar, settings) are handled by the renderer's
 * keyboard hook so they do not steal keys from other applications.
 */
export function registerGlobalShortcuts({ getWindow, restartDSH }: Deps): void {
  const reg = (accelerator: string, handler: () => void): void => {
    const ok = globalShortcut.register(accelerator, handler);
    if (!ok) console.warn(`[shortcuts] failed to register ${accelerator} (may be in use)`);
  };

  // Command palette summon (focuses the window and opens the palette).
  reg('CommandOrControl+K', () => {
    const w = getWindow();
    if (!w) return;
    if (w.isMinimized()) w.restore();
    w.show();
    w.focus();
    w.webContents.send(IPC.shortcutCommandPalette);
  });

  // Force-restart DSH.
  reg('CommandOrControl+Shift+R', () => restartDSH());
}

export function unregisterGlobalShortcuts(): void {
  globalShortcut.unregisterAll();
}
