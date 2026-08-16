import { Notification } from 'electron';
import type { DSHManager } from './service/dsh-manager';
import type { ConfigStore } from './config/store';
import type { ServiceStatus } from '../shared/types';

/**
 * Native notifications for service lifecycle transitions (ready, error, crash
 * auto-restart). Guarded by the `notifications` config flag.
 */
export function setupNotifications(manager: DSHManager, config: ConfigStore): void {
  let prev: ServiceStatus = manager.getState().status;

  manager.on('state', (state) => {
    const cur = state.status;
    const changed = cur !== prev;
    prev = cur;

    if (!changed || !config.getAll().notifications || !Notification.isSupported()) return;

    if (cur === 'running') {
      new Notification({ title: 'DSH Desktop', body: `DSH is ready on port ${state.port}` }).show();
    } else if (cur === 'error') {
      new Notification({ title: 'DSH Desktop', body: `DSH error: ${state.lastError ?? 'unknown error'}` }).show();
    } else if (cur === 'starting' && state.restartCount > 0) {
      new Notification({
        title: 'DSH Desktop',
        body: `DSH crashed — auto-restarting (attempt ${state.restartCount})`,
      }).show();
    }
  });
}
