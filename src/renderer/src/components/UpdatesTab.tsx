import { useCallback, useEffect, useState } from 'react';
import { dsh } from '../lib/ipc-client';
import type { DSHVersionInfo, UpdateStatus } from '../../../shared/types';

function describeUpdate(s: UpdateStatus): string {
  switch (s.state) {
    case 'idle':
      return 'Not checked';
    case 'dev':
      return 'Dev build (auto-update unavailable)';
    case 'checking':
      return 'Checking…';
    case 'available':
      return 'Update available';
    case 'not-available':
      return 'Up to date';
    case 'downloading':
      return `Downloading… ${s.percent ?? 0}%`;
    case 'downloaded':
      return 'Downloaded — ready to install';
    case 'error':
      return 'Error';
    default:
      return s.state;
  }
}

export function UpdatesTab(): JSX.Element {
  const [update, setUpdate] = useState<UpdateStatus>({ state: 'idle' });
  const [dshInfo, setDshInfo] = useState<DSHVersionInfo | null>(null);
  const [dshBusy, setDshBusy] = useState(false);

  useEffect(() => {
    void dsh.updater.getStatus().then(setUpdate);
    return dsh.updater.onStatus(setUpdate);
  }, []);

  const refreshDsh = useCallback(() => {
    void dsh.dshVersion.get().then(setDshInfo);
  }, []);

  useEffect(() => {
    refreshDsh();
  }, [refreshDsh]);

  const updateDsh = async (): Promise<void> => {
    setDshBusy(true);
    try {
      await dsh.dshVersion.update();
      // Give npx a moment to re-resolve after the restart before re-querying.
      await new Promise((r) => setTimeout(r, 2000));
      await dsh.dshVersion.get().then(setDshInfo);
    } finally {
      setDshBusy(false);
    }
  };

  return (
    <div className="settings__fields">
      <div className="updates__section">
        <div className="updates__section-title">Application</div>
        <div className="updates__status">
          <span className="updates__state">{describeUpdate(update)}</span>
          {update.version && <span className="updates__version">v{update.version}</span>}
        </div>
        {update.state === 'downloading' && update.percent !== undefined && (
          <div className="updates__progress">
            <div className="updates__progress-bar" style={{ width: `${update.percent}%` }} />
          </div>
        )}
        <div className="updates__actions">
          <button className="btn" onClick={() => void dsh.updater.check()}>
            Check for updates
          </button>
          {update.state === 'available' && (
            <button className="btn btn--primary" onClick={() => void dsh.updater.download()}>
              Download
            </button>
          )}
          {update.state === 'downloaded' && (
            <button className="btn btn--primary" onClick={() => dsh.updater.install()}>
              Restart & install
            </button>
          )}
        </div>
        {update.message && <div className="updates__hint">{update.message}</div>}
      </div>

      <div className="settings__divider" />

      <div className="updates__section">
        <div className="updates__section-title">DeepSeek Harness (DSH)</div>
        <div className="updates__status">
          <span className="updates__state">Installed: {dshInfo?.current ?? '…'}</span>
          <span className="updates__version">Latest: {dshInfo?.latest ?? '…'}</span>
        </div>
        <div className="updates__actions">
          <button className="btn" onClick={refreshDsh}>
            Refresh
          </button>
          <button className="btn btn--primary" disabled={dshBusy} onClick={() => void updateDsh()}>
            Update DSH
          </button>
        </div>
        <div className="updates__hint">
          DSH is fetched on demand via npx; updating restarts the service to pick up the latest version.
        </div>
      </div>
    </div>
  );
}
