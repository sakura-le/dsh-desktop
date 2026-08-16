import { useServiceStore } from '../stores/service-store';
import { useUIStore } from '../stores/ui-store';
import { WhaleLogo } from './WhaleLogo';

export function Sidebar(): JSX.Element {
  const state = useServiceStore((s) => s.state);
  const start = useServiceStore((s) => s.start);
  const stop = useServiceStore((s) => s.stop);
  const restart = useServiceStore((s) => s.restart);

  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);
  const activateTab = useUIStore((s) => s.activateTab);
  const openTab = useUIStore((s) => s.openTab);

  const status = state?.status ?? 'idle';
  const running = status === 'running';
  const busy = status === 'starting' || status === 'stopping';
  const port = state?.port;

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <WhaleLogo size={16} className="sidebar__logo" />
        <span>DSH Desktop</span>
      </div>

      <div className="sidebar__section">Views</div>
      <button className="sidebar__item" onClick={() => activateTab('dsh-main')}>
        Chat
      </button>
      <button className="sidebar__item" onClick={() => openTab('logs')}>
        Logs
      </button>
      <button className="sidebar__item" onClick={() => openTab('history')}>
        History
      </button>

      <div className="sidebar__section">Service</div>
      <button className="sidebar__item" disabled={running || busy} onClick={() => void start()}>
        Start service
      </button>
      <button className="sidebar__item" disabled={!running || busy} onClick={() => void stop()}>
        Stop service
      </button>
      <button className="sidebar__item" disabled={!running || busy} onClick={() => void restart()}>
        Restart service
      </button>

      <div className="sidebar__section">General</div>
      <button className="sidebar__item" onClick={() => setSettingsOpen(true)}>
        Settings
      </button>
      <button
        className="sidebar__item"
        disabled={!running}
        onClick={() => window.open(`http://127.0.0.1:${port}`, '_blank')}
      >
        Open in browser
      </button>

      <div className="sidebar__footer">v0.1.0-draft</div>
    </aside>
  );
}
