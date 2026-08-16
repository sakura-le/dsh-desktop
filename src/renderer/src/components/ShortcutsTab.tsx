const SHORTCUTS: Array<[string, string]> = [
  ['Cmd / Ctrl + K', 'Command palette'],
  ['Cmd / Ctrl + N', 'New conversation'],
  ['Cmd / Ctrl + 1–9', 'Switch tab'],
  ['Cmd / Ctrl + B', 'Toggle left sidebar'],
  ['Cmd / Ctrl + Shift + B', 'Toggle right context panel'],
  ['Cmd / Ctrl + W', 'Close tab'],
  ['Cmd / Ctrl + ,', 'Open settings'],
  ['Cmd / Ctrl + Shift + R', 'Force-restart DSH'],
];

export function ShortcutsTab(): JSX.Element {
  return (
    <div className="settings__fields">
      <div className="settings__note">
        Global shortcuts are wired up in Phase 3; this list reflects the planned bindings.
      </div>
      <div className="shortcut-list">
        {SHORTCUTS.map(([keys, action]) => (
          <div className="shortcut-list__row" key={keys}>
            <span className="shortcut-list__keys">{keys}</span>
            <span className="shortcut-list__action">{action}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
