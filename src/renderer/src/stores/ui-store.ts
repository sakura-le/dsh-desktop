import { create } from 'zustand';

export type TabKind = 'dsh' | 'logs' | 'history';

export interface Tab {
  id: string;
  kind: TabKind;
  title: string;
  closable: boolean;
}

let seq = 0;
const uid = (): string => `t${Date.now().toString(36)}${(seq++).toString(36)}`;

const INITIAL_TABS: Tab[] = [
  { id: 'dsh-main', kind: 'dsh', title: 'Chat', closable: false },
  { id: 'logs', kind: 'logs', title: 'Logs', closable: true },
  { id: 'history', kind: 'history', title: 'History', closable: true },
];

interface UIStore {
  sidebarOpen: boolean;
  contextOpen: boolean;
  settingsOpen: boolean;
  paletteOpen: boolean;
  /** Whether the window is maximized (used to toggle rounded corners). */
  maximized: boolean;
  tabs: Tab[];
  activeTabId: string;

  toggleSidebar: () => void;
  toggleContext: () => void;
  setSettingsOpen: (v: boolean) => void;
  setPaletteOpen: (v: boolean) => void;
  setMaximized: (v: boolean) => void;

  /** Add a new independent DSH (Chat) tab and activate it. */
  addDshTab: () => void;
  /** Activate the singleton logs/history tab (creating it if it was closed). */
  openTab: (kind: Exclude<TabKind, 'dsh'>) => void;
  closeTab: (id: string) => void;
  activateTab: (id: string) => void;
  activateTabIndex: (index: number) => void;
}

export const useUIStore = create<UIStore>((set, get) => ({
  sidebarOpen: true,
  contextOpen: true,
  settingsOpen: false,
  paletteOpen: false,
  maximized: false,
  tabs: INITIAL_TABS,
  activeTabId: 'dsh-main',

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleContext: () => set((s) => ({ contextOpen: !s.contextOpen })),
  setSettingsOpen: (v) => set({ settingsOpen: v }),
  setPaletteOpen: (v) => set({ paletteOpen: v }),
  setMaximized: (v) => set({ maximized: v }),

  addDshTab: () => {
    const count = get().tabs.filter((t) => t.kind === 'dsh').length;
    const tab: Tab = { id: uid(), kind: 'dsh', title: `Chat ${count + 1}`, closable: true };
    set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
  },

  openTab: (kind) => {
    const existing = get().tabs.find((t) => t.kind === kind);
    if (existing) {
      set({ activeTabId: existing.id });
    } else {
      const title = kind === 'logs' ? 'Logs' : 'History';
      const tab: Tab = { id: uid(), kind, title, closable: true };
      set((s) => ({ tabs: [...s.tabs, tab], activeTabId: tab.id }));
    }
  },

  closeTab: (id) => {
    const { tabs, activeTabId } = get();
    const tab = tabs.find((t) => t.id === id);
    if (!tab || !tab.closable) return;

    const idx = tabs.findIndex((t) => t.id === id);
    const next = tabs.filter((t) => t.id !== id);
    let nextActive = activeTabId;
    if (activeTabId === id) {
      const candidate = next[Math.min(idx, next.length - 1)];
      nextActive = candidate ? candidate.id : next[next.length - 1]?.id ?? '';
    }
    set({ tabs: next, activeTabId: nextActive });
  },

  activateTab: (id) => set({ activeTabId: id }),
  activateTabIndex: (index) => {
    const tab = get().tabs[index];
    if (tab) set({ activeTabId: tab.id });
  },
}));
