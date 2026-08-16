import { useUIStore, type Tab } from '../stores/ui-store';

export function TabBar(): JSX.Element {
  const tabs = useUIStore((s) => s.tabs);
  const activeTabId = useUIStore((s) => s.activeTabId);
  const activateTab = useUIStore((s) => s.activateTab);
  const closeTab = useUIStore((s) => s.closeTab);
  const addDshTab = useUIStore((s) => s.addDshTab);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const toggleContext = useUIStore((s) => s.toggleContext);
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const contextOpen = useUIStore((s) => s.contextOpen);

  return (
    <div className="tabbar">
      <div className="tabbar__tabs">
        {tabs.map((tab: Tab) => (
          <div
            key={tab.id}
            className={`tab${tab.id === activeTabId ? ' tab--active' : ''}`}
            onClick={() => activateTab(tab.id)}
          >
            <span className="tab__title">{tab.title}</span>
            {tab.closable && (
              <button
                className="tab__close"
                title="Close tab"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        <button className="tabbar__new" title="New chat tab (Ctrl/Cmd+N)" onClick={addDshTab}>
          +
        </button>
      </div>

      <div className="tabbar__actions">
        <button
          className={`tabbar__icon${sidebarOpen ? ' tabbar__icon--on' : ''}`}
          title="Toggle sidebar (Ctrl/Cmd+B)"
          onClick={toggleSidebar}
        >
          ◧
        </button>
        <button
          className={`tabbar__icon${contextOpen ? ' tabbar__icon--on' : ''}`}
          title="Toggle context panel (Ctrl/Cmd+Shift+B)"
          onClick={toggleContext}
        >
          ◨
        </button>
      </div>
    </div>
  );
}
