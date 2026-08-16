import { useEffect, useRef } from 'react';
import { useServiceStore } from '../stores/service-store';
import { DEFAULT_PORT } from '../../../shared/constants';
import { dsh } from '../lib/ipc-client';

interface Props {
  /** Webview session partition; a distinct partition gives an independent DSH session. */
  partition?: string;
}

// DSH Harness applies its theme via these two DOM fields (see
// @deepseek-ai/dsh-client-ui-theme): body[data-ds-dark-theme] and the CSS
// color-scheme. We drive them directly for visual sync, and persist the
// `ui-theme` preference through DSH's HTTP settings API.
const setDshThemeJs = (dark: boolean): string =>
  `document.documentElement.style.colorScheme = ${dark ? "'dark'" : "'light'"};` +
  `document.body.toggleAttribute('data-ds-dark-theme', ${dark});`;

const readDshThemeJs = `document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light'`;

/**
 * M4 — Embeds the DSH web UI via Electron's `<webview>` guest. It keeps the DSH
 * appearance (dark/light) in two-way sync with the shell theme: the shell
 * applies its theme to DSH (visually + persisted), and polls DSH's theme to
 * follow changes made inside the DSH appearance settings.
 */
export function DSHWebView({ partition }: Props): JSX.Element {
  const ref = useRef<DSHWebviewElement>(null);
  const readyRef = useRef(false);
  const lastApplyRef = useRef(0);
  const hasAppliedRef = useRef(false);
  const port = useServiceStore((s) => s.state?.port) ?? DEFAULT_PORT;
  const url = `http://127.0.0.1:${port}`;
  const theme = useServiceStore((s) => s.config?.theme);

  // Mark ready, inject the DeepSeek theme CSS and apply the current shell theme
  // once the guest has loaded. Never touch executeJavaScript before dom-ready.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onDomReady = (): void => {
      readyRef.current = true;
      void dsh.system
        .getThemeCss()
        .then((css) => {
          if (css) void el.insertCSS(css);
        })
        .catch(() => {});

      const t = useServiceStore.getState().config?.theme;
      if (t === 'dark' || t === 'light') {
        hasAppliedRef.current = true;
        lastApplyRef.current = Date.now();
        void el.executeJavaScript(setDshThemeJs(t === 'dark')).catch(() => {});
        void dsh.dshTheme.set(t);
      }
    };

    el.addEventListener('dom-ready', onDomReady);
    return () => {
      el.removeEventListener('dom-ready', onDomReady);
      readyRef.current = false;
    };
  }, []);

  // Shell -> DSH: apply the theme on change (only once the guest is ready).
  useEffect(() => {
    if (theme !== 'dark' && theme !== 'light') return;
    const el = ref.current;
    if (!el || !readyRef.current) return;
    hasAppliedRef.current = true;
    lastApplyRef.current = Date.now();
    void el.executeJavaScript(setDshThemeJs(theme === 'dark')).catch(() => {});
    void dsh.dshTheme.set(theme);
  }, [theme]);

  // DSH -> Shell: poll DSH's resolved theme and follow changes made inside DSH.
  // A short cooldown after each shell apply prevents the poll from racing the
  // initial apply and wrongly overriding the shell theme.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const id = setInterval(() => {
      if (!readyRef.current) return;
      if (!hasAppliedRef.current) return;
      if (Date.now() - lastApplyRef.current < 2500) return;
      void el
        .executeJavaScript(readDshThemeJs)
        .then((dsTheme) => {
          if (dsTheme !== 'dark' && dsTheme !== 'light') return;
          const store = useServiceStore.getState();
          const current = store.config?.theme;
          if (current && current !== dsTheme) {
            void store.updateConfig({ theme: dsTheme });
          }
        })
        .catch(() => {});
    }, 800);

    return () => clearInterval(id);
  }, []);

  return <webview ref={ref} className="webview__frame" src={url} partition={partition} />;
}
