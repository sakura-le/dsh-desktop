import { app } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DEFAULT_CONFIG } from '../../shared/constants';
import type { AppConfig } from '../../shared/types';

/**
 * Minimal JSON-backed config store persisted in the app's userData directory.
 * Kept dependency-free (no native modules) so the wrapper builds everywhere.
 */
export class ConfigStore {
  private data: AppConfig;
  private readonly file: string;

  constructor() {
    this.file = join(app.getPath('userData'), 'config.json');
    this.data = this.load();
  }

  private load(): AppConfig {
    try {
      if (existsSync(this.file)) {
        const text = readFileSync(this.file, 'utf8').replace(/^\uFEFF/, '');
        const raw = JSON.parse(text) as Partial<AppConfig>;
        return { ...DEFAULT_CONFIG, ...raw };
      }
    } catch (err) {
      console.error('[config] failed to load, falling back to defaults:', err);
    }
    return { ...DEFAULT_CONFIG };
  }

  getAll(): AppConfig {
    return { ...this.data };
  }

  set(patch: Partial<AppConfig>): AppConfig {
    this.data = { ...this.data, ...patch };
    this.persist();
    return this.getAll();
  }

  private persist(): void {
    try {
      mkdirSync(dirname(this.file), { recursive: true });
      writeFileSync(this.file, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('[config] failed to persist:', err);
    }
  }
}
