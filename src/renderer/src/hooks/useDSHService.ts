import { useEffect } from 'react';
import { useServiceStore } from '../stores/service-store';
import { dsh } from '../lib/ipc-client';

/**
 * Bootstraps the renderer: hydrates initial state once and subscribes to live
 * service-state and log events pushed from the main process.
 */
export function useDSHService(): void {
  const hydrate = useServiceStore((s) => s.hydrate);

  useEffect(() => {
    void hydrate();

    const offState = dsh.service.onState((s) => {
      useServiceStore.getState().setState(s);
    });
    const offLog = dsh.service.onLog((e) => {
      useServiceStore.getState().appendLog(e);
    });

    return () => {
      offState();
      offLog();
    };
  }, [hydrate]);
}
