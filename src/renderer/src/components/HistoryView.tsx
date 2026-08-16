import { useCallback, useEffect, useState } from 'react';
import { dsh } from '../lib/ipc-client';
import { formatTime } from '../lib/format';
import type { HistoryEntry } from '../../../shared/types';

/** Activity journal tab: persisted service events, dropped files and actions. */
export function HistoryView(): JSX.Element {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);

  const refresh = useCallback(() => {
    void dsh.history.list().then(setEntries);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="history">
      <div className="history__header">
        <span>Activity journal</span>
        <div className="history__actions">
          <button className="btn" onClick={refresh}>
            Refresh
          </button>
          <button
            className="btn"
            onClick={() => {
              void dsh.history.clear().then(() => setEntries([]));
            }}
          >
            Clear
          </button>
        </div>
      </div>

      <div className="history__list">
        {entries.length === 0 && <div className="history__empty">No activity recorded yet.</div>}
        {[...entries].reverse().map((e) => (
          <div key={e.id} className={`history__entry history__entry--${e.kind}`}>
            <span className="history__ts">{formatTime(e.ts)}</span>
            <div className="history__body">
              <span className="history__message">{e.message}</span>
              {e.detail && <span className="history__detail">{e.detail}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
