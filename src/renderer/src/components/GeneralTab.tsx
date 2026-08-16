import { useEffect, useState } from 'react';
import { useServiceStore } from '../stores/service-store';
import { dsh } from '../lib/ipc-client';

export function GeneralTab(): JSX.Element | null {
  const config = useServiceStore((s) => s.config);
  const updateConfig = useServiceStore((s) => s.updateConfig);

  const [port, setPort] = useState('');
  const [savingPort, setSavingPort] = useState(false);

  useEffect(() => {
    if (config) setPort(String(config.port));
  }, [config]);

  if (!config) return null;

  const toggle = (patch: Parameters<typeof updateConfig>[0]): void => {
    void updateConfig(patch);
  };

  const savePort = async (): Promise<void> => {
    const n = Number.parseInt(port, 10);
    if (!Number.isFinite(n) || n < 1 || n > 65535) return;
    setSavingPort(true);
    await updateConfig({ port: n });
    setSavingPort(false);
  };

  return (
    <div className="settings__fields">
      <label className="field">
        <span className="field__label">Port</span>
        <div className="field__row">
          <input
            className="input"
            type="number"
            min={1}
            max={65535}
            value={port}
            onChange={(e) => setPort(e.target.value)}
          />
          <button className="btn" disabled={savingPort} onClick={() => void savePort()}>
            Apply
          </button>
        </div>
        <span className="field__hint">Takes effect after restarting the service.</span>
      </label>

      <label className="field">
        <span className="field__label">Theme</span>
        <select
          className="input"
          value={config.theme}
          onChange={(e) => toggle({ theme: e.target.value as 'dark' | 'light' })}
        >
          <option value="dark">Dark (DeepSeek)</option>
          <option value="light">Light (DeepSeek)</option>
        </select>
        <span className="field__hint">Applies instantly across the shell.</span>
      </label>

      <div className="settings__divider" />

      <ToggleRow
        title="Start DSH on launch"
        hint="Automatically start the backend when the app opens."
        checked={config.autoStartDSH}
        onChange={(v) => toggle({ autoStartDSH: v })}
      />
      <ToggleRow
        title="Close to tray"
        hint="Closing the window keeps DSH running in the background."
        checked={config.closeToTray}
        onChange={(v) => toggle({ closeToTray: v })}
      />
      <ToggleRow
        title="Auto-restart on crash"
        hint={`Restart DSH up to ${config.maxRestarts} times after an unexpected exit.`}
        checked={config.autoRestart}
        onChange={(v) => toggle({ autoRestart: v })}
      />
      <ToggleRow
        title="Launch at login"
        hint="Register the app to start when you sign in to the OS."
        checked={config.launchAtLogin}
        onChange={(v) => {
          void dsh.system.setLaunchAtLogin(v);
          void updateConfig({ launchAtLogin: v });
        }}
      />
    </div>
  );
}

interface ToggleRowProps {
  title: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}

function ToggleRow({ title, hint, checked, onChange }: ToggleRowProps): JSX.Element {
  return (
    <label className="toggle-row">
      <span>
        <span className="toggle-row__title">{title}</span>
        <span className="toggle-row__hint">{hint}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
