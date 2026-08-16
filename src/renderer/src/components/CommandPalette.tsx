import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useServiceStore } from '../stores/service-store';
import { useUIStore } from '../stores/ui-store';

interface Command {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
}

/** Subsequence fuzzy match (case-insensitive). */
function fuzzyMatch(query: string, text: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const t = text.toLowerCase();
  let qi = 0;
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) qi++;
  }
  return qi === q.length;
}

/** Cmd/Ctrl+K command palette with fuzzy search and keyboard navigation. */
export function CommandPalette(): JSX.Element | null {
  const open = useUIStore((s) => s.paletteOpen);
  const setOpen = useUIStore((s) => s.setPaletteOpen);

  const status = useServiceStore((s) => s.state?.status);
  const port = useServiceStore((s) => s.state?.port);
  const start = useServiceStore((s) => s.start);
  const stop = useServiceStore((s) => s.stop);
  const restart = useServiceStore((s) => s.restart);

  const addDshTab = useUIStore((s) => s.addDshTab);
  const openTab = useUIStore((s) => s.openTab);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const toggleContext = useUIStore((s) => s.toggleContext);
  const setSettingsOpen = useUIStore((s) => s.setSettingsOpen);

  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const running = status === 'running';

  const commands: Command[] = [
    { id: 'start', label: 'Start DSH service', hint: 'Launch the backend', run: () => void start() },
    { id: 'stop', label: 'Stop DSH service', run: () => void stop() },
    { id: 'restart', label: 'Restart DSH service', run: () => void restart() },
    { id: 'new-tab', label: 'New chat tab', hint: 'Ctrl/Cmd+N', run: () => addDshTab() },
    { id: 'logs', label: 'Open Logs tab', run: () => openTab('logs') },
    { id: 'history', label: 'Open History tab', run: () => openTab('history') },
    { id: 'sidebar', label: 'Toggle sidebar', hint: 'Ctrl/Cmd+B', run: () => toggleSidebar() },
    { id: 'context', label: 'Toggle context panel', hint: 'Ctrl/Cmd+Shift+B', run: () => toggleContext() },
    { id: 'settings', label: 'Open settings', hint: 'Ctrl/Cmd+,', run: () => setSettingsOpen(true) },
    {
      id: 'browser',
      label: 'Open DSH in browser',
      run: () => window.open(`http://127.0.0.1:${port ?? 3080}`, '_blank'),
    },
  ];

  // Reset on open.
  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
    return;
  }, [open]);

  if (!open) return null;

  const filtered = commands.filter((c) => fuzzyMatch(query, `${c.label} ${c.hint ?? ''}`));

  const run = (cmd: Command): void => {
    cmd.run();
    setOpen(false);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      const c = filtered[index];
      if (c) run(c);
    }
  };

  return (
    <div className="palette" onClick={() => setOpen(false)}>
      <div className="palette__panel" onClick={(e) => e.stopPropagation()}>
        <input
          ref={inputRef}
          className="palette__input"
          placeholder="Type a command…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
        />
        <div className="palette__list">
          {filtered.length === 0 && <div className="palette__empty">No matching commands.</div>}
          {filtered.map((c, i) => (
            <div
              key={c.id}
              className={`palette__item${i === index ? ' palette__item--active' : ''}${c.id === 'start' && running ? ' palette__item--muted' : ''}`}
              onMouseEnter={() => setIndex(i)}
              onClick={() => run(c)}
            >
              <span className="palette__label">{c.label}</span>
              {c.hint && <span className="palette__hint">{c.hint}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
