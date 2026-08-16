import type { DSHDesktopAPI } from '../../../shared/types';

/** Typed access to the API the preload script exposed as `window.dsh`. */
export const dsh: DSHDesktopAPI = window.dsh;
