import { exec } from 'node:child_process';
import { get as httpsGet } from 'node:https';
import type { AppConfig, DSHVersionInfo } from '../shared/types';

interface Cached<T> {
  value: T;
  at: number;
}

const TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * DSH package version management. Since the wrapper spawns DSH through
 * `npx <package>` (which resolves the latest version each run), "updating"
 * simply clears the cache and restarts the service so npx re-resolves.
 */
export class DSHVersionManager {
  private currentCache: Cached<string> | null = null;
  private latestCache: Cached<string | null> | null = null;

  constructor(
    private readonly getConfig: () => AppConfig,
    private readonly restartService: () => Promise<unknown>,
  ) {}

  async get(): Promise<DSHVersionInfo> {
    const [current, latest] = await Promise.all([this.getCurrent(), this.getLatest()]);
    return { current, latest };
  }

  async getCurrent(): Promise<string> {
    if (this.currentCache && Date.now() - this.currentCache.at < TTL_MS) return this.currentCache.value;
    const v = await this.queryCurrent();
    this.currentCache = { value: v, at: Date.now() };
    return v;
  }

  async getLatest(): Promise<string | null> {
    if (this.latestCache && Date.now() - this.latestCache.at < TTL_MS) return this.latestCache.value;
    const v = await this.queryLatest();
    this.latestCache = { value: v, at: Date.now() };
    return v;
  }

  async update(): Promise<void> {
    this.currentCache = null;
    this.latestCache = null;
    await this.restartService();
  }

  private queryCurrent(): Promise<string> {
    const { dshPackage } = this.getConfig();
    // `exec` runs through the shell, which resolves `npx` (.cmd) on Windows.
    const cmd = `npx --yes ${dshPackage} --version`;
    return new Promise((resolve) => {
      exec(cmd, { timeout: 30_000, windowsHide: true }, (err, stdout) => {
        const v = stdout?.trim();
        resolve(!err && v ? v : 'unknown');
      });
    });
  }

  private queryLatest(): Promise<string | null> {
    const { dshPackage } = this.getConfig();
    const url = `https://registry.npmjs.org/${dshPackage}/latest`;
    return new Promise((resolve) => {
      const req = httpsGet(url, { headers: { Accept: 'application/json' } }, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const json = JSON.parse(data) as { version?: string };
            resolve(json.version ?? null);
          } catch {
            resolve(null);
          }
        });
      });
      req.on('error', () => resolve(null));
      req.setTimeout(10_000, () => {
        req.destroy();
        resolve(null);
      });
    });
  }
}
