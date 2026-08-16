import { useState } from 'react';
import { GeneralTab } from './GeneralTab';
import { ModelTab } from './ModelTab';
import { ShortcutsTab } from './ShortcutsTab';
import { AboutTab } from './AboutTab';
import { UpdatesTab } from './UpdatesTab';

type TabKey = 'general' | 'model' | 'shortcuts' | 'updates' | 'about';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'general', label: 'General' },
  { key: 'model', label: 'Model' },
  { key: 'shortcuts', label: 'Shortcuts' },
  { key: 'updates', label: 'Updates' },
  { key: 'about', label: 'About' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Full settings page with a left tab rail and right content area. */
export function SettingsPage({ open, onClose }: Props): JSX.Element | null {
  const [tab, setTab] = useState<TabKey>('general');

  if (!open) return null;

  return (
    <div className="settings" onClick={onClose}>
      <div className="settings__panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings__rail">
          {TABS.map((t) => (
            <button
              key={t.key}
              className={`settings__tab${tab === t.key ? ' settings__tab--active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="settings__content">
          <div className="settings__header">
            <span>{TABS.find((t) => t.key === tab)?.label}</span>
            <button className="settings__close" onClick={onClose}>
              ✕
            </button>
          </div>
          <div className="settings__body">
            {tab === 'general' && <GeneralTab />}
            {tab === 'model' && <ModelTab />}
            {tab === 'shortcuts' && <ShortcutsTab />}
            {tab === 'updates' && <UpdatesTab />}
            {tab === 'about' && <AboutTab />}
          </div>
        </div>
      </div>
    </div>
  );
}
