import type { DSHDesktopAPI } from './shared/types';

declare global {
  interface Window {
    dsh: DSHDesktopAPI;
  }
}

export {};
