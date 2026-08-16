import { EventEmitter } from 'node:events';
import { spawn, type ChildProcess } from 'node:child_process';
import treeKill from 'tree-kill';
import { tcpProbe } from './health-check';
import { isPortInUse } from '../utils/port';
import { LogBuffer } from './log-buffer';
import {
  DSH_HOST,
  GRACEFUL_STOP_TIMEOUT_MS,
  HEALTH_POLL_MS,
  HEALTH_TIMEOUT_MS,
  RESTART_DELAY_MS,
} from '../../shared/constants';
import type { AppConfig, ServiceState } from '../../shared/types';

/**
 * M1 — Service Lifecycle Manager.
 *
 * Owns the `npx @deepseek-ai/dsh web` child process end-to-end:
 * spawn, health polling, log capture, graceful shutdown (SIGTERM -> wait ->
 * force tree-kill), crash detection and bounded auto-restart. Emits `state`
 * events whenever the service state changes.
 */
export class DSHManager extends EventEmitter {
  readonly logs = new LogBuffer(2000);

  private child: ChildProcess | null = null;
  private state: ServiceState;
  private stopping = false;
  private healthTimer: ReturnType<typeof setInterval> | null = null;
  private healthDeadline = 0;
  private restartTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingRestarts = 0;

  constructor(private readonly getConfig: () => AppConfig) {
    super();
    this.state = {
      status: 'idle',
      port: getConfig().port,
      pid: null,
      ready: false,
      startedAt: null,
      lastError: null,
      restartCount: 0,
      version: null,
    };
  }

  getState(): ServiceState {
    return { ...this.state };
  }

  private setState(patch: Partial<ServiceState>): void {
    this.state = { ...this.state, ...patch };
    this.emit('state', this.getState());
  }

  /** True when the service is actively starting or running. */
  isActive(): boolean {
    return this.state.status === 'starting' || this.state.status === 'running';
  }

  // ---------------------------------------------------------------- start

  async start(): Promise<ServiceState> {
    if (this.state.status === 'running' || this.state.status === 'starting') {
      return this.getState();
    }
    this.stopping = false;
    this.pendingRestarts = 0;
    return this.spawnAndWait();
  }

  private async spawnAndWait(): Promise<ServiceState> {
    const cfg = this.getConfig();
    const port = cfg.port;

    this.logs.push('info', `Checking port ${port} before starting DSH…`);

    // Port conflict detection. If something is already listening and answers a
    // TCP probe, treat it as an existing DSH instance and attach to it rather
    // than spawning a second one.
    if (await isPortInUse(port)) {
      if (await tcpProbe(DSH_HOST, port)) {
        this.logs.push('info', `DSH already listening on http://${DSH_HOST}:${port} — attaching.`);
        this.setState({
          status: 'running',
          ready: true,
          pid: null,
          startedAt: Date.now(),
          lastError: null,
          restartCount: 0,
        });
        return this.getState();
      }
      const err = `Port ${port} is occupied by another process that is not answering as DSH.`;
      this.logs.push('error', err);
      this.setState({ status: 'error', ready: false, lastError: err });
      return this.getState();
    }

    this.setState({ status: 'starting', ready: false, lastError: null, startedAt: Date.now(), pid: null });

    let child: ChildProcess;
    try {
      child = this.spawnProcess(cfg);
    } catch (err) {
      // spawn can throw synchronously (e.g. EINVAL on Windows .cmd files).
      const message = `Failed to spawn DSH: ${err instanceof Error ? err.message : String(err)}`;
      this.logs.push('error', message);
      this.setState({ status: 'error', ready: false, pid: null, lastError: message });
      return this.getState();
    }
    this.child = child;
    this.setState({ pid: child.pid ?? null });

    this.attachStdio(child);

    child.once('error', (err) => {
      this.logs.push('error', `Failed to spawn DSH: ${err.message}`);
      if (this.child !== child) return; // already handled by `exit`
      this.child = null;
      if (!this.stopping) this.handleUnexpectedExit(1);
    });

    child.once('exit', (code, signal) => {
      this.stopHealthPoll();
      if (this.child === child) this.child = null;
      if (this.stopping) {
        // Expected shutdown — no restart.
        this.setState({ status: 'stopped', ready: false, pid: null });
        return;
      }
      const exitCode = code ?? (signal ? 1 : 0);
      this.handleUnexpectedExit(exitCode);
    });

    await this.waitForHealth(child);
    return this.getState();
  }

  private spawnProcess(cfg: AppConfig): ChildProcess {
    const args = ['--yes', cfg.dshPackage, ...cfg.dshArgs, '--host', DSH_HOST, '--port', String(cfg.port)];
    const command = `npx ${args.join(' ')}`;
    this.logs.push('info', `Spawning: ${command}`);

    const env = { ...process.env, PORT: String(cfg.port) };

    if (process.platform === 'win32') {
      // Windows cannot spawn .cmd/.bat files directly (EINVAL). Run a single
      // command string through the shell — avoids EINVAL and the DEP0190
      // args-with-shell warning. Every token comes from trusted config with no
      // spaces or shell metacharacters.
      return spawn(command, {
        shell: true,
        env,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: false,
      });
    }

    return spawn('npx', args, {
      env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: false,
    });
  }

  private attachStdio(child: ChildProcess): void {
    const onData =
      (level: 'stdout' | 'stderr') =>
      (chunk: Buffer): void => {
        const text = chunk.toString();
        for (const line of text.split(/\r?\n/)) {
          const trimmed = line.trimEnd();
          if (trimmed) this.logs.push(level, trimmed);
        }
      };
    child.stdout?.on('data', onData('stdout'));
    child.stderr?.on('data', onData('stderr'));
  }

  private async waitForHealth(child: ChildProcess): Promise<void> {
    const port = this.getConfig().port;
    this.healthDeadline = Date.now() + HEALTH_TIMEOUT_MS;

    return new Promise((resolve) => {
      const poll = async (): Promise<void> => {
        if (this.stopping || this.child !== child) return resolve();
        if (Date.now() > this.healthDeadline) {
          this.stopHealthPoll();
          const err = `DSH did not become ready within ${HEALTH_TIMEOUT_MS / 1000}s.`;
          this.logs.push('error', err);
          // Kill the possibly-still-running child so a retry starts clean.
          if (this.child === child && child.pid) {
            this.forceKill(child.pid, () => {});
            this.child = null;
          }
          this.setState({ status: 'error', ready: false, pid: null, lastError: err });
          return resolve();
        }
        if (await tcpProbe(DSH_HOST, port, 1500)) {
          this.stopHealthPoll();
          this.logs.push('info', `DSH is ready on http://${DSH_HOST}:${port}`);
          this.setState({
            status: 'running',
            ready: true,
            lastError: null,
            restartCount: 0,
          });
          return resolve();
        }
      };
      this.healthTimer = setInterval(poll, HEALTH_POLL_MS);
      void poll();
    });
  }

  private stopHealthPoll(): void {
    if (this.healthTimer) {
      clearInterval(this.healthTimer);
      this.healthTimer = null;
    }
  }

  private handleUnexpectedExit(code: number): void {
    this.stopHealthPoll();
    const cfg = this.getConfig();
    const message = `DSH exited unexpectedly (code ${code}).`;
    this.logs.push('error', message);

    if (cfg.autoRestart && this.pendingRestarts < cfg.maxRestarts && !this.stopping) {
      this.pendingRestarts += 1;
      const attempt = this.pendingRestarts;
      this.logs.push('warn', `Auto-restarting DSH (attempt ${attempt}/${cfg.maxRestarts}) in ${RESTART_DELAY_MS / 1000}s…`);
      this.setState({ status: 'starting', ready: false, lastError: message, restartCount: attempt });
      this.restartTimer = setTimeout(() => {
        this.restartTimer = null;
        if (!this.stopping) void this.spawnAndWait();
      }, RESTART_DELAY_MS);
    } else {
      this.setState({ status: 'error', ready: false, pid: null, lastError: message });
    }
  }

  // ----------------------------------------------------------------- stop

  async stop(): Promise<ServiceState> {
    if (this.state.status === 'stopped' || this.state.status === 'idle') {
      this.setState({ status: 'stopped', ready: false, pid: null });
      return this.getState();
    }

    this.stopping = true;
    this.stopHealthPoll();
    if (this.restartTimer) {
      clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }

    const child = this.child;
    if (!child || !child.pid) {
      // We were "running" attached to an external instance we don't own;
      // nothing to kill.
      this.setState({ status: 'stopped', ready: false, pid: null });
      this.stopping = false;
      return this.getState();
    }

    this.setState({ status: 'stopping' });
    this.logs.push('info', `Stopping DSH (pid ${child.pid})…`);

    await this.gracefulKill(child);

    this.child = null;
    this.stopping = false;
    this.setState({ status: 'stopped', ready: false, pid: null });
    this.logs.push('info', 'DSH stopped.');
    return this.getState();
  }

  private gracefulKill(child: ChildProcess): Promise<void> {
    return new Promise((resolve) => {
      const pid = child.pid;
      if (pid == null) return resolve();

      let settled = false;
      const finish = (): void => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      const timer = setTimeout(() => {
        this.logs.push('warn', 'Graceful stop timed out — force-killing the process tree.');
        this.forceKill(pid, finish);
      }, GRACEFUL_STOP_TIMEOUT_MS);

      child.once('exit', () => {
        clearTimeout(timer);
        finish();
      });

      try {
        // POSIX: graceful. Windows: TerminateProcess (immediate, no handlers).
        child.kill('SIGTERM');
      } catch {
        clearTimeout(timer);
        this.forceKill(pid, finish);
      }
    });
  }

  private forceKill(pid: number, done: () => void): void {
    if (process.platform === 'win32') {
      // taskkill /T /F kills the whole tree (npx -> node -> dsh).
      const killer = spawn('taskkill', ['/pid', String(pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore',
      });
      killer.once('exit', () => done());
      killer.once('error', () => done());
      // Belt-and-braces fallback via tree-kill if taskkill is unavailable.
      const fallback = setTimeout(() => treeKill(pid, 'SIGKILL', () => done()), 1500);
      killer.once('exit', () => clearTimeout(fallback));
    } else {
      treeKill(pid, 'SIGKILL', () => done());
    }
  }

  async restart(): Promise<ServiceState> {
    await this.stop();
    return this.start();
  }

  /** Best-effort synchronous teardown for app quit (zombie-process guard). */
  dispose(): void {
    this.stopHealthPoll();
    if (this.restartTimer) clearTimeout(this.restartTimer);
    if (this.child && this.child.pid) {
      this.stopping = true;
      this.forceKill(this.child.pid, () => {});
    }
  }
}
