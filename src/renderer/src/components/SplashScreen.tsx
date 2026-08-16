import { useState } from 'react';
import { useServiceStore } from '../stores/service-store';
import { formatTime } from '../lib/format';
import { WhaleLogo } from './WhaleLogo';

/**
 * Splash / loading screen, following the plan §4.3 timing spec:
 *   logo (200ms) -> title/subtitle (400ms) -> progress (600ms) -> logs (800ms).
 * Shows a red progress + [Retry] [View logs] on startup failure/timeout.
 */
export function SplashScreen(): JSX.Element {
  const state = useServiceStore((s) => s.state);
  const logs = useServiceStore((s) => s.logs);
  const start = useServiceStore((s) => s.start);
  const restart = useServiceStore((s) => s.restart);
  const [showLogs, setShowLogs] = useState(false);

  const status = state?.status ?? 'idle';
  const isError = status === 'error';
  const isBusy = status === 'starting' || status === 'stopping';
  const isIdle = status === 'idle' || status === 'stopped';
  const recent = logs.slice(-8);

  const subtitle = isError
    ? 'DSH failed to start'
    : isBusy
      ? 'Initializing DSH…'
      : 'DSH service is not running';

  return (
    <div className="splash">
      <WhaleLogo size={64} className="splash__logo" />
      <div className="splash__title">DSH Desktop</div>
      <div className="splash__subtitle">{subtitle}</div>

      {(isBusy || isError) && (
        <div className={`splash__progress${isError ? ' splash__progress--error' : ''}`}>
          <div className="splash__progress-bar" />
        </div>
      )}

      {isError && (
        <>
          <div className="splash__error">{state?.lastError ?? 'Startup timed out waiting for the DSH service.'}</div>
          <div className="splash__actions">
            <button className="btn btn--primary" onClick={() => void restart()}>
              Retry
            </button>
            <button className="btn" onClick={() => setShowLogs((v) => !v)}>
              {showLogs ? 'Hide logs' : 'View logs'}
            </button>
          </div>
        </>
      )}

      {isIdle && (
        <button className="btn btn--primary" onClick={() => void start()}>
          Start DSH service
        </button>
      )}

      <div className={`splash__logs${showLogs ? ' splash__logs--expanded' : ''}`}>
        {recent.length === 0 && <div className="log-line log-line--muted">Waiting for service output…</div>}
        {recent.map((l, i) => (
          <div key={`${l.ts}-${i}`} className={`log-line log-line--${l.level}`}>
            <span className="log-line__ts">{formatTime(l.ts)}</span>
            <span className="log-line__text">{l.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
