import { useRef, useState, type DragEvent } from 'react';
import { useDSHService } from './hooks/useDSHService';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useTheme } from './hooks/useTheme';
import { useServiceStore } from './stores/service-store';
import { useUIStore } from './stores/ui-store';
import { SplashScreen } from './components/SplashScreen';
import { Workspace } from './components/Workspace';
import { TitleBar } from './components/TitleBar';
import { StatusBar } from './components/StatusBar';
import { dsh } from './lib/ipc-client';

export default function App(): JSX.Element {
  useDSHService();
  useKeyboardShortcuts();
  useTheme();

  const ready = useServiceStore((s) => s.state?.status === 'running');
  const maximized = useUIStore((s) => s.maximized);

  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const depth = useRef(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string): void => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  const onDragEnter = (e: DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    depth.current += 1;
    setDragging(true);
  };
  const onDragOver = (e: DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
  };
  const onDragLeave = (e: DragEvent<HTMLDivElement>): void => {
    depth.current -= 1;
    if (depth.current <= 0) {
      depth.current = 0;
      setDragging(false);
    }
  };
  const onDrop = (e: DragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    depth.current = 0;
    setDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    const paths = files.map((f) => dsh.system.getPathForFile(f)).filter(Boolean);
    if (paths.length === 0) return;

    dsh.system.showNotification('DSH Desktop', `Dropped ${paths.length} file(s)`);
    void dsh.history.add({ kind: 'files', message: `Dropped ${paths.length} file(s)`, detail: paths.join(', ') });
    showToast(`Dropped ${paths.length} file(s): ${paths.join(', ')}`);
  };

  return (
    <div
      className={`app-root${maximized ? ' app-root--maximized' : ''}`}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <TitleBar />
      <div className="app-main">{ready ? <Workspace /> : <SplashScreen />}</div>
      <StatusBar />

      {dragging && (
        <div className="drop-overlay">
          <div className="drop-overlay__inner">Drop files onto DSH</div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
