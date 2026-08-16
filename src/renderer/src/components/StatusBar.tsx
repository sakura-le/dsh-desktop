import { useServiceStore } from '../stores/service-store';
import { StatusDot } from './StatusDot';
import { DEFAULT_PORT } from '../../../shared/constants';

export function StatusBar(): JSX.Element {
  const state = useServiceStore((s) => s.state);
  const version = useServiceStore((s) => s.appVersion);

  const status = state?.status ?? 'idle';
  const port = state?.port ?? DEFAULT_PORT;

  return (
    <footer className="statusbar">
      <StatusDot status={status} />
      <span className="statusbar__item">Port {port}</span>
      {state?.pid ? <span className="statusbar__item">PID {state.pid}</span> : null}
      {state && state.restartCount > 0 ? (
        <span className="statusbar__item statusbar__item--warn">Restarts {state.restartCount}</span>
      ) : null}

      <span className="statusbar__spacer" />

      {/* Token usage slot — wired in Phase 3 once the DSH token meter is bridged. */}
      <span className="statusbar__item" title="Token usage tracking arrives in Phase 3">
        Tokens <span className="statusbar__muted">—</span>
      </span>
      <span className="statusbar__item">DSH Desktop v{version ?? '…'}</span>
    </footer>
  );
}
