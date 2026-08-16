import type * as React from 'react';

declare global {
  /** Minimal typing for Electron's `<webview>` guest element. */
  interface DSHWebviewElement extends HTMLElement {
    src: string;
    insertCSS(css: string): Promise<string>;
    executeJavaScript(code: string, userGesture?: boolean): Promise<unknown>;
    reload(): void;
  }

  namespace JSX {
    interface IntrinsicElements {
      webview: React.DetailedHTMLProps<
        React.HTMLAttributes<DSHWebviewElement> & { src?: string; partition?: string },
        DSHWebviewElement
      >;
    }
  }
}

export {};
