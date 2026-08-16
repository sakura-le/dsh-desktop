import { useEffect, useRef } from 'react';
import { useServiceStore } from '../stores/service-store';
import { formatTime } from '../lib/format';

/** Full-width native log viewer (one of the workspace tabs). */
export function LogViewer(): JSX.Element {
  const logs = useServiceStore((s) => s.logs);
  const containerRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  // Keep pinned to the bottom on new logs unless the user scrolled up.
  useEffect(() => {
    const el = containerRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [logs]);

  return (
    <div
      className="logviewer"
      ref={containerRef}
      onScroll={(e) => {
        const el = e.currentTarget;
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      }}
    >
      {logs.length === 0 && <div className="log-line log-line--muted">No service output yet.</div>}
      {logs.map((l, i) => (
        <div key={`${l.ts}-${i}`} className={`log-line log-line--${l.level}`}>
          <span className="log-line__ts">{formatTime(l.ts)}</span>
          <span className="log-line__text">{l.text}</span>
        </div>
      ))}
    </div>
  );
}
