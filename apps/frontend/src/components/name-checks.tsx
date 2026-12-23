import type { NameChecksProps } from '../interfaces/name-checks-props.interface';
import { AgentName } from './agent-name';
import { CheckField } from './check-field';
import './name-checks.css';

/** Picks any number of agents. */
export function NameChecks({ legend, agentIds, selected, onChange }: NameChecksProps) {
  return (
    <fieldset className="name-checks">
      <legend>{legend}</legend>
      {agentIds.map((id) => (
        <CheckField
          key={id}
          label={<AgentName id={id} />}
          checked={selected.includes(id)}
          onChange={(checked) =>
            onChange(
              agentIds.filter((other) => (other === id ? checked : selected.includes(other))),
            )
          }
        />
      ))}
    </fieldset>
  );
}
