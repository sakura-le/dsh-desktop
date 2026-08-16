import { useServiceStore } from '../stores/service-store';
import { WhaleLogo } from './WhaleLogo';

export function AboutTab(): JSX.Element | null {
  const version = useServiceStore((s) => s.appVersion);

  return (
    <div className="settings__fields">
      <div className="about">
        <WhaleLogo size={48} className="about__logo" />
        <div className="about__name">DSH Desktop</div>
        <div className="about__version">Version {version ?? '…'}</div>
      </div>

      <div className="settings__note">
        DSH Desktop is a third-party community wrapper for DeepSeek Harness. DeepSeek Harness and its
        related trademarks are owned by DeepSeek (Hangzhou DeepSeek Artificial Intelligence Basic
        Technology Research Co., Ltd.). This project is not affiliated with DeepSeek.
      </div>

      <div className="settings__note">
        All data is stored locally. No telemetry is included, and error-log collection requires explicit
        opt-in (not yet implemented).
      </div>

      <div className="settings__note">
        Shell code is MIT-licensed. The DSH runtime itself is fetched on demand via npx and is not
        redistributed.
      </div>
    </div>
  );
}
