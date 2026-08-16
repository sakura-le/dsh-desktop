import type { AppConfig } from './types';

export const DEFAULT_CONFIG: AppConfig = {
  port: 3080,
  dshPackage: '@deepseek-ai/dsh',
  dshArgs: ['web'],
  autoStartDSH: true,
  launchAtLogin: false,
  closeToTray: true,
  autoRestart: true,
  maxRestarts: 3,
  theme: 'dark',
  notifications: true,
};

export const DEFAULT_PORT = 3080;

/** How long to wait for DSH to become healthy before reporting a timeout. */
export const HEALTH_TIMEOUT_MS = 30_000;

/** Poll interval for the health check. */
export const HEALTH_POLL_MS = 500;

/** How long to wait for a graceful exit before force-killing the tree. */
export const GRACEFUL_STOP_TIMEOUT_MS = 5_000;

/** Delay before an auto-restart attempt. */
export const RESTART_DELAY_MS = 1_500;

/** Host DSH binds to; localhost only for safety. */
export const DSH_HOST = '127.0.0.1';
