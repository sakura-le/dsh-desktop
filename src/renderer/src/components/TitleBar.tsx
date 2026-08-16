import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react';
import { dsh } from '../lib/ipc-client';
import { useUIStore } from '../stores/ui-store';
import { WhaleLogo } from './WhaleLogo';

const isMac = dsh.system.platform === 'darwin';

function MaximizeIcon(): JSX.Element {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function RestoreIcon(): JSX.Element {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <rect x="0.5" y="2.5" width="7" height="7" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M2.5 2.5 V0.5 H9.5 V7.5 H7.5" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function MinimizeIcon(): JSX.Element {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <line x1="0" y1="5" x2="10" y2="5" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

function CloseIcon(): JSX.Element {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M0 0 L10 10 M10 0 L0 10" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/**
 * Custom frameless title bar. Dragging is implemented manually with pointer
 * capture (the native `-webkit-app-region: drag` swallows mouse events, which
 * breaks double-click-to-maximize), and double-click toggles maximize/restore.
 */
export function TitleBar(): JSX.Element {
  const maximized = useUIStore((s) => s.maximized);
  const setMaximized = useUIStore((s) => s.setMaximized);
  const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    if (isMac) return;
    void dsh.window.isMaximized().then(setMaximized);
    return dsh.window.onMaximizeChange(setMaximized);
  }, [setMaximized]);

  const onPointerDown = (e: PointerEvent<HTMLElement>): void => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('.titlebar__controls')) return;
    dragRef.current = { dragging: true, lastX: e.screenX, lastY: e.screenY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>): void => {
    if (!dragRef.current.dragging) return;
    const dx = e.screenX - dragRef.current.lastX;
    const dy = e.screenY - dragRef.current.lastY;
    dragRef.current.lastX = e.screenX;
    dragRef.current.lastY = e.screenY;
    if (dx !== 0 || dy !== 0) dsh.window.moveBy(dx, dy);
  };

  const onPointerUp = (e: PointerEvent<HTMLElement>): void => {
    dragRef.current.dragging = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const handleDoubleClick = (e: MouseEvent<HTMLElement>): void => {
    if ((e.target as HTMLElement).closest('.titlebar__controls')) return;
    dsh.window.toggleMaximize();
  };

  return (
    <header
      className={`titlebar${isMac ? ' titlebar--mac' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={handleDoubleClick}
    >
      <div className="titlebar__title">
        <WhaleLogo size={16} className="titlebar__logo" />
        <span>DSH Desktop</span>
      </div>

      {!isMac && (
        <div className="titlebar__controls">
          <button className="titlebar__btn" title="Minimize" onClick={() => dsh.window.minimize()}>
            <MinimizeIcon />
          </button>
          <button
            className="titlebar__btn"
            title={maximized ? 'Restore' : 'Maximize'}
            onClick={() => dsh.window.toggleMaximize()}
          >
            {maximized ? <RestoreIcon /> : <MaximizeIcon />}
          </button>
          <button className="titlebar__btn titlebar__btn--close" title="Close" onClick={() => dsh.window.close()}>
            <CloseIcon />
          </button>
        </div>
      )}
    </header>
  );
}
