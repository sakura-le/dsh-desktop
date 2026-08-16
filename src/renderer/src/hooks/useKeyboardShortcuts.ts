import { useEffect } from 'react';
import { useUIStore } from '../stores/ui-store';
import { dsh } from '../lib/ipc-client';

function isEditable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || el.isContentEditable;
}

/**
 * In-app keyboard shortcuts (non-global): tabs, sidebar/context, settings.
 * Cmd/Ctrl+K and Cmd/Ctrl+Shift+R are handled as system-wide shortcuts in main.
 */
export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (isEditable(e.target)) return;

      const key = e.key.toLowerCase();
      const s = useUIStore.getState();

      if (key === 'k') {
        // Fallback if the global shortcut is unavailable.
        e.preventDefault();
        s.setPaletteOpen(true);
        return;
      }
      if (key === 'n') {
        e.preventDefault();
        s.addDshTab();
        return;
      }
      if (key === 'w') {
        e.preventDefault();
        s.closeTab(s.activeTabId);
        return;
      }
      if (key === ',') {
        e.preventDefault();
        s.setSettingsOpen(!s.settingsOpen);
        return;
      }
      if (key === 'b') {
        e.preventDefault();
        if (e.shiftKey) s.toggleContext();
        else s.toggleSidebar();
        return;
      }
      if (/^[1-9]$/.test(key)) {
        e.preventDefault();
        s.activateTabIndex(Number.parseInt(key, 10) - 1);
      }
    };

    const onEscape = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return;
      const s = useUIStore.getState();
      if (s.paletteOpen) s.setPaletteOpen(false);
      else if (s.settingsOpen) s.setSettingsOpen(false);
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('keydown', onEscape);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keydown', onEscape);
    };
  }, []);

  // Global Cmd/Ctrl+K from the main process opens the palette.
  useEffect(() => dsh.system.onCommandPalette(() => useUIStore.getState().setPaletteOpen(true)), []);
}
