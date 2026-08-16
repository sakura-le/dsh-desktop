import { useServiceStore } from '../stores/service-store';
import { formatTime } from '../lib/format';
import { DEFAULT_PORT } from '../../../shared/constants';

export function ContextPanel(): JSX.Element {
  const state = useServiceStore((s) => s.state);
  const logs = useServiceStore((s) => s.logs);

  const port = state?.port ?? DEFAULT_PORT;
  const url = `http://127.0.0.1:${port}`;

  const rows: Array<[string, string]> = [
    ['Status', state?.status ?? 'idle'],
    ['URL', url],
    ['PID', state?.pid ? String(state.pid) : '—'],
    ['Restarts', String(state?.restartCount ?? 0)],
    ['Last error', state?.lastError ?? '—'],
  ];

  return (
    <aside className="context">
      <div className="context__header">Context</div>

      <div className="context__section">Service</div>
      <div className="kv">
        {rows.map(([k, v]) => (
          <div className="kv__row" key={k}>
            <span className="kv__key">{k}</span>
            <span className="kv__value" title={v}>
              {v}
            </span>
          </div>
        ))}
      </div>

      <div className="context__section">Logs</div>
      <div className="context__logs">
        {logs.length === 0 && <div className="log-line log-line--muted">No output yet.</div>}
        {logs.slice(-200).map((l, i) => (
          <div key={`${l.ts}-${i}`} className={`log-line log-line--${l.level}`}>
            <span className="log-line__ts">{formatTime(l.ts)}</span>
            <span className="log-line__text">{l.text}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
