import { app, BrowserWindow } from 'electron';
import { ConfigStore } from './config/store';
import { HistoryStore } from './config/history-store';
import { DSHManager } from './service/dsh-manager';
import { DSHVersionManager } from './dsh-version';
import { registerIpcHandlers } from './ipc/handlers';
import { createMainWindow, getMainWindow, showMainWindow } from './window/main-window';
import { createTray } from './window/tray';
import { registerGlobalShortcuts, unregisterGlobalShortcuts } from './shortcuts';
import { setupNotifications } from './notifications';
import type { ServiceStatus } from '../shared/types';

// ---------------------------------------------------------------------------
// Single-instance lock: a second launch focuses the existing window instead of
// spawning another DSH backend.
// ---------------------------------------------------------------------------
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let config: ConfigStore | null = null;
  let manager: DSHManager | null = null;
  let history: HistoryStore | null = null;
  let quitting = false; // true once the graceful shutdown sequence has begun

  app.on('second-instance', () => showMainWindow());

  app.whenReady().then(() => {
    config = new ConfigStore();
    history = new HistoryStore();
    const cfg = config.getAll();

    // OS login autostart is configurable and off by default.
    if (process.platform !== 'linux') {
      try {
        app.setLoginItemSettings({ openAtLogin: cfg.launchAtLogin });
      } catch {
        /* ignore unsupported platforms */
      }
    }

    const win = createMainWindow();
    manager = new DSHManager(() => config!.getAll());
    const dshVersion = new DSHVersionManager(
      () => config!.getAll(),
      () => manager!.restart(),
    );

    registerIpcHandlers({
      getWindow: () => getMainWindow(),
      manager,
      config,
      history,
      dshVersion,
    });

    // Record service lifecycle transitions in the local activity journal.
    let prevStatus: ServiceStatus = manager.getState().status;
    manager.on('state', (state) => {
      if (state.status !== prevStatus) {
        prevStatus = state.status;
        history!.add({
          kind: 'service',
          message: `DSH service ${state.status}`,
          detail: state.lastError ? `error: ${state.lastError}` : `port ${state.port}`,
        });
      }
    });

    setupNotifications(manager, config);
    registerGlobalShortcuts({
      getWindow: () => getMainWindow(),
      restartDSH: () => void manager!.restart(),
    });

    // Tray is best-effort: headless/CI sessions may have no system tray.
    try {
      createTray(manager, () => app.quit());
    } catch (err) {
      console.error('[tray] failed to create tray, continuing without it:', err);
    }

    // Close-to-tray: hiding the window keeps DSH running in the background.
    win.on('close', (e) => {
      if (!quitting && config!.getAll().closeToTray) {
        e.preventDefault();
        win.hide();
      }
    });

    // Auto-start the DSH backend on launch (the whole point of the wrapper).
    if (cfg.autoStartDSH) {
      void manager.start();
    }
  });

  // ---------------------------------------------------------------------
  // Quit flow: SIGTERM -> wait up to 5s -> force tree-kill -> app quits.
  // ---------------------------------------------------------------------
  app.on('before-quit', (event) => {
    if (quitting) return; // allow the second pass through
    if (!manager || !manager.isActive()) return;

    event.preventDefault();
    quitting = true;
    void manager
      .stop()
      .catch((err) => console.error('[quit] failed to stop DSH:', err))
      .finally(() => app.quit());
  });

  // Last-resort zombie-process guard + global shortcut cleanup.
  app.on('will-quit', () => {
    unregisterGlobalShortcuts();
    manager?.dispose();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else {
      showMainWindow();
    }
  });
}
