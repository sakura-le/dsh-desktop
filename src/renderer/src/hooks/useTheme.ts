import { useEffect } from 'react';
import { useServiceStore } from '../stores/service-store';

/** Applies the configured theme (dark/light) to the document root. */
export function useTheme(): void {
  const theme = useServiceStore((s) => s.config?.theme);

  useEffect(() => {
    if (theme === 'light' || theme === 'dark') {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);
}
