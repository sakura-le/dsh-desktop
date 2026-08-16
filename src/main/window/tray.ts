import { Menu, Tray, app, nativeImage } from 'electron';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import type { DSHManager } from '../service/dsh-manager';
import { showMainWindow, getMainWindow } from './main-window';

const STATUS_LABEL: Record<string, string> = {
  idle: 'Not started',
  starting: 'Starting…',
  running: 'Running',
  stopping: 'Stopping…',
  stopped: 'Stopped',
  error: 'Error',
};

/** System tray with the DeepSeek whale icon; status is shown via the tooltip. */
export function createTray(manager: DSHManager, onQuit: () => void): Tray {
  const tray = new Tray(resolveTrayIcon());

  const rebuild = (): void => {
    const state = manager.getState();
    const running = state.status === 'running';
    const starting = state.status === 'starting' || state.status === 'stopping';

    tray.setToolTip(`DSH Desktop — ${STATUS_LABEL[state.status] ?? state.status}`);

    const menu = Menu.buildFromTemplate([
      { label: 'Open DSH Desktop', click: () => showMainWindow() },
      { type: 'separator' },
      {
        label: running ? 'Stop DSH service' : 'Start DSH service',
        enabled: !starting,
        click: () => void (running ? manager.stop() : manager.start()),
      },
      { label: 'Restart DSH service', enabled: running, click: () => void manager.restart() },
      { type: 'separator' },
      { label: 'Quit DSH Desktop', click: onQuit },
    ]);

    tray.setContextMenu(menu);
  };

  rebuild();
  manager.on('state', rebuild);
  tray.on('click', () => {
    const win = getMainWindow();
    if (win && win.isVisible() && !win.isMinimized()) {
      win.hide();
    } else {
      showMainWindow();
    }
  });

  return tray;
}

function resolveTrayIcon(): Electron.NativeImage {
  const p = join(app.getAppPath(), 'resources', 'tray', 'icon.png');
  if (existsSync(p)) {
    const img = nativeImage.createFromPath(p);
    if (!img.isEmpty()) {
      // Downscale to a crisp tray size.
      const size = img.getSize();
      if (size.width > 32) return img.resize({ width: 16, height: 16 });
      return img;
    }
  }
  return nativeImage.createEmpty();
}
