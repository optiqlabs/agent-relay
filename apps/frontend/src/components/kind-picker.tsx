import { AgentKind } from '@agentrelay/shared';
import { AGENT_KIND_LABELS } from '../constants/agent-kinds';
import type { KindPickerProps } from '../interfaces/kind-picker-props.interface';
import { AgentLogo } from './agent-logo';
import './kind-picker.css';

/** Picks the app that an agent runs in, by its logo. */
export function KindPicker({ value, onChange }: KindPickerProps) {
  return (
    <fieldset className="kind-picker">
      <legend>App</legend>
      {Object.values(AgentKind).map((kind) => (
        <label key={kind} className="kind-picker__option">
          <input
            type="radio"
            name="agent-kind"
            value={kind}
            checked={kind === value}
            onChange={() => onChange(kind)}
          />
          <AgentLogo kind={kind} />
          {AGENT_KIND_LABELS[kind]}
        </label>
      ))}
    </fieldset>
  );
}
