import { useServiceStore } from '../stores/service-store';

/** Read-only view of the DSH invocation; model/API-key live inside the DSH UI. */
export function ModelTab(): JSX.Element | null {
  const config = useServiceStore((s) => s.config);
  if (!config) return null;

  const command = `npx ${config.dshPackage} ${config.dshArgs.join(' ')}`;

  return (
    <div className="settings__fields">
      <div className="settings__note">
        Model selection, API keys and parameters are configured inside the embedded DeepSeek Harness web UI.
        The fields below show how this wrapper launches DSH.
      </div>

      <label className="field">
        <span className="field__label">DSH package</span>
        <input className="input" readOnly value={config.dshPackage} />
      </label>

      <label className="field">
        <span className="field__label">Command</span>
        <input className="input input--mono" readOnly value={command} />
      </label>
    </div>
  );
}
