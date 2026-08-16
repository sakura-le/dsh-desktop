import type { ServiceStatus } from '../../../shared/types';

interface Props {
  status: ServiceStatus | undefined;
}

const LABELS: Record<ServiceStatus, string> = {
  idle: 'Not started',
  starting: 'Starting…',
  running: 'Running',
  stopping: 'Stopping…',
  stopped: 'Stopped',
  error: 'Error',
};

export function StatusDot({ status }: Props): JSX.Element {
  const s = status ?? 'idle';
  return (
    <span className={`status-dot status-dot--${s}`} title={LABELS[s]}>
      <span className="status-dot__core" />
      <span className="status-dot__label">{LABELS[s]}</span>
    </span>
  );
}
