import type { NameChecksProps } from '../interfaces/name-checks-props.interface';
import { AgentName } from './agent-name';
import { CheckField } from './check-field';

/** Picks any number of agents. */
export function NameChecks({ legend, agentIds, selected, onChange }: NameChecksProps) {
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
      <legend className="float-left mr-3 text-xs leading-7 font-bold text-foreground/80">
        {legend}
      </legend>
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
