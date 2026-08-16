import { EventEmitter } from 'node:events';
import type { LogEntry, LogLevel } from '../../shared/types';

/**
 * Bounded in-memory log buffer. Emits a `log` event for every pushed entry so
 * the main process can stream lines to the renderer in real time.
 */
export class LogBuffer extends EventEmitter {
  private lines: LogEntry[] = [];

  constructor(private readonly capacity = 2000) {
    super();
  }

  push(level: LogLevel, text: string): void {
    const entry: LogEntry = { ts: Date.now(), level, text };
    this.lines.push(entry);
    if (this.lines.length > this.capacity) {
      this.lines.splice(0, this.lines.length - this.capacity);
    }
    this.emit('log', entry);
  }

  getAll(): LogEntry[] {
    return [...this.lines];
  }

  clear(): void {
    this.lines = [];
  }
}
