/**
 * Types shared between the Electron main process, preload bridge and renderer.
 */

/** Lifecycle state of the DSH backend service. */
export type ServiceStatus =
  | 'idle' // not yet started
  | 'starting' // process spawned, waiting for health check
  | 'running' // health check passed
  | 'stopping' // graceful shutdown in progress
  | 'stopped' // fully stopped
  | 'error'; // crashed / failed to start

export interface ServiceState {
  status: ServiceStatus;
  port: number;
  /** PID of the spawned DSH process, or null when not owned by us. */
  pid: number | null;
  /** True once the health check has succeeded. */
  ready: boolean;
  /** Epoch ms when the current run started. */
  startedAt: number | null;
  lastError: string | null;
  /** Number of auto-restart attempts since the last clean start. */
  restartCount: number;
  /** Detected DSH version, if reported in logs. */
  version: string | null;
}

export type LogLevel = 'info' | 'warn' | 'error' | 'stdout' | 'stderr';

export interface LogEntry {
  ts: number;
  level: LogLevel;
  text: string;
}

export interface AppConfig {
  /** Port the DSH web server binds to (default 3080). */
  port: number;
  /** npm package that provides the `dsh` binary. */
  dshPackage: string;
  /** Arguments passed after the package, e.g. ["web"]. */
  dshArgs: string[];
  /** Auto-start the DSH backend when the app launches. */
  autoStartDSH: boolean;
  /** Register the app to launch at OS login. */
  launchAtLogin: boolean;
  /** Closing the window hides to tray instead of quitting. */
  closeToTray: boolean;
  /** Automatically restart DSH after an unexpected crash. */
  autoRestart: boolean;
  /** Maximum auto-restart attempts before giving up. */
  maxRestarts: number;
  /** UI theme. */
  theme: 'dark' | 'light';
  /** Show native notifications for service lifecycle events. */
  notifications: boolean;
}

/** A persisted entry in the local activity journal (Phase 3 history store). */
export interface HistoryEntry {
  id: string;
  ts: number;
  kind: 'service' | 'files' | 'action';
  message: string;
  detail?: string;
}

/** App auto-update state surfaced by electron-updater. */
export interface UpdateStatus {
  state: 'idle' | 'dev' | 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error';
  version?: string;
  percent?: number;
  message?: string;
}

/** Current vs latest DSH package version. */
export interface DSHVersionInfo {
  current: string;
  latest: string | null;
}

/** The API surface exposed to the renderer via contextBridge as `window.dsh`. */
export interface DSHDesktopAPI {
  service: {
    start(): Promise<ServiceState>;
    stop(): Promise<ServiceState>;
    restart(): Promise<ServiceState>;
    getState(): Promise<ServiceState>;
    getLogs(): Promise<LogEntry[]>;
    /** Subscribe to state changes; returns an unsubscribe function. */
    onState(cb: (state: ServiceState) => void): () => void;
    /** Subscribe to log lines; returns an unsubscribe function. */
    onLog(cb: (entry: LogEntry) => void): () => void;
  };
  window: {
    minimize(): void;
    toggleMaximize(): void;
    /** Trigger the native close flow (respects close-to-tray). */
    close(): void;
    /** Hide to tray directly. */
    hide(): void;
    isMaximized(): Promise<boolean>;
    /** Subscribe to maximize/unmaximize changes; returns an unsubscribe function. */
    onMaximizeChange(cb: (maximized: boolean) => void): () => void;
    /** Move the window by a screen-space delta (manual titlebar drag). */
    moveBy(dx: number, dy: number): void;
  };
  system: {
    getVersion(): Promise<string>;
    setLaunchAtLogin(enabled: boolean): Promise<boolean>;
    getLaunchAtLogin(): Promise<boolean>;
    showNotification(title: string, body: string): void;
    /** The bundled DeepSeek theme CSS injected into the DSH web UI. */
    getThemeCss(): Promise<string>;
    /** The current OS platform (e.g. 'win32' | 'darwin' | 'linux'). */
    platform: string;
    /** Resolve the on-disk path of a dropped DOM File (drag & drop). */
    getPathForFile(file: File): string;
    /** Subscribe to the global Cmd/Ctrl+K command-palette shortcut. */
    onCommandPalette(cb: () => void): () => void;
  };
  /** Local activity journal (service events, dropped files, actions). */
  history: {
    list(): Promise<HistoryEntry[]>;
    add(entry: { kind: HistoryEntry['kind']; message: string; detail?: string }): Promise<HistoryEntry[]>;
    clear(): Promise<void>;
  };
  /** App auto-update (electron-updater). */
  updater: {
    check(): Promise<void>;
    download(): Promise<void>;
    install(): void;
    getStatus(): Promise<UpdateStatus>;
    onStatus(cb: (status: UpdateStatus) => void): () => void;
  };
  /** DSH package version management. */
  dshVersion: {
    get(): Promise<DSHVersionInfo>;
    update(): Promise<void>;
  };
  /** Persist DSH's own theme preference (ui-theme) via its settings API. */
  dshTheme: {
    set(preference: 'dark' | 'light'): Promise<void>;
  };
  config: {
    get(): Promise<AppConfig>;
    set(patch: Partial<AppConfig>): Promise<AppConfig>;
  };
}
