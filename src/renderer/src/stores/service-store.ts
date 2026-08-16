import { create } from 'zustand';
import { dsh } from '../lib/ipc-client';
import type { AppConfig, LogEntry, ServiceState } from '../../../shared/types';

const MAX_UI_LOGS = 500;

interface ServiceStore {
  state: ServiceState | null;
  logs: LogEntry[];
  config: AppConfig | null;
  appVersion: string | null;
  setState: (s: ServiceState) => void;
  appendLog: (e: LogEntry) => void;
  hydrate: () => Promise<void>;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  restart: () => Promise<void>;
  updateConfig: (patch: Partial<AppConfig>) => Promise<void>;
}

export const useServiceStore = create<ServiceStore>((set) => ({
  state: null,
  logs: [],
  config: null,
  appVersion: null,

  setState: (s) => set({ state: s }),
  appendLog: (e) =>
    set((st) => ({ logs: [...st.logs.slice(-(MAX_UI_LOGS - 1)), e] })),

  hydrate: async () => {
    const [state, logs, config, appVersion] = await Promise.all([
      dsh.service.getState(),
      dsh.service.getLogs(),
      dsh.config.get(),
      dsh.system.getVersion(),
    ]);
    set({ state, logs: logs.slice(-MAX_UI_LOGS), config, appVersion });
  },

  start: async () => set({ state: await dsh.service.start() }),
  stop: async () => set({ state: await dsh.service.stop() }),
  restart: async () => set({ state: await dsh.service.restart() }),
  updateConfig: async (patch) => set({ config: await dsh.config.set(patch) }),
}));
