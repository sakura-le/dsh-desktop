import { app } from 'electron';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { HistoryEntry } from '../../shared/types';

const MAX_ENTRIES = 500;

/**
 * Local activity journal, persisted as JSON in the app's userData directory.
 * Kept dependency-free (no native SQLite build step); records service lifecycle
 * events, dropped files and user actions. A SQLite-backed store (better-sqlite3)
 * is the planned hardening path when richer querying is needed.
 */
export class HistoryStore {
  private entries: HistoryEntry[] = [];
  private readonly file: string;

  constructor() {
    this.file = join(app.getPath('userData'), 'history.json');
    this.entries = this.load();
  }

  private load(): HistoryEntry[] {
    try {
      if (existsSync(this.file)) {
        const text = readFileSync(this.file, 'utf8').replace(/^\uFEFF/, '');
        const raw = JSON.parse(text) as HistoryEntry[];
        if (Array.isArray(raw)) return raw.slice(-MAX_ENTRIES);
      }
    } catch (err) {
      console.error('[history] failed to load:', err);
    }
    return [];
  }

  list(): HistoryEntry[] {
    return [...this.entries];
  }

  add(entry: { kind: HistoryEntry['kind']; message: string; detail?: string }): HistoryEntry[] {
    this.entries.push({ id: randomUUID(), ts: Date.now(), ...entry });
    if (this.entries.length > MAX_ENTRIES) {
      this.entries.splice(0, this.entries.length - MAX_ENTRIES);
    }
    this.persist();
    return this.list();
  }

  clear(): void {
    this.entries = [];
    this.persist();
  }

  private persist(): void {
    try {
      mkdirSync(dirname(this.file), { recursive: true });
      writeFileSync(this.file, JSON.stringify(this.entries, null, 2), 'utf8');
    } catch (err) {
      console.error('[history] failed to persist:', err);
    }
  }
}
