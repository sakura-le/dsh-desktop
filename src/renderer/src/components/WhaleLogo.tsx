import { WHALE_PATH } from './whale-path';

interface Props {
  size?: number;
  className?: string;
}

/**
 * The DeepSeek whale logo (black whale), rendered as an inline SVG so it can be
 * tinted via `currentColor` — white on the dark shell, brand color on demand.
 */
export function WhaleLogo({ size = 16, className }: Props): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 50 50" className={className} fill="none" aria-hidden="true">
      <path d={WHALE_PATH} fill="currentColor" />
    </svg>
  );
}
