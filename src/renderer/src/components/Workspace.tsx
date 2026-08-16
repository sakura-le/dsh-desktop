import { useUIStore } from '../stores/ui-store';
import { Sidebar } from './Sidebar';
import { TabBar } from './TabBar';
import { DSHWebView } from './DSHWebView';
import { LogViewer } from './LogViewer';
import { HistoryView } from './HistoryView';
import { ContextPanel } from './ContextPanel';
import { SettingsPage } from './SettingsPage';
import { CommandPalette } from './CommandPalette';

/** Main three-column workspace: Sidebar | Tabs+content | ContextPanel. */
export function Workspace(): JSX.Element {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const contextOpen = useUIStore((s) => s.contextOpen);
  const tabs = useUIStore((s) => s.tabs);
  const activeTabId = useUIStore((s) => s.activeTabId);
  const settingsOpen = useUIStore((s) => s.settingsOpen);
  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const dshTabs = tabs.filter((t) => t.kind === 'dsh');

  return (
    <div className="app-body">
      {sidebarOpen && <Sidebar />}

      <main className="workspace">
        <TabBar />
        <div className="workspace__content">
          {/* Keep all DSH webviews mounted so their state survives tab switches. */}
          {dshTabs.map((t) => (
            <div
              key={t.id}
              className="workspace__pane"
              style={{ display: t.id === activeTabId ? 'flex' : 'none' }}
            >
              <DSHWebView partition={t.id === 'dsh-main' ? 'persist:dsh' : `persist:dsh-${t.id}`} />
            </div>
          ))}
          {activeTab?.kind === 'logs' && <LogViewer />}
          {activeTab?.kind === 'history' && <HistoryView />}
        </div>
      </main>

      {contextOpen && <ContextPanel />}
      <SettingsPage open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CommandPalette />
    </div>
  );
}
