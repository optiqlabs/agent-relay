import type { NameChecksProps } from '../interfaces/name-checks-props.interface';
import { CheckField } from './check-field';
import './name-checks.css';

/** Picks any number of agents. */
export function NameChecks({ legend, names, selected, onChange }: NameChecksProps) {
  return (
    <fieldset className="name-checks">
      <legend>{legend}</legend>
      {names.map((name) => (
        <CheckField
          key={name}
          label={name}
          checked={selected.includes(name)}
          onChange={(checked) =>
            onChange(names.filter((other) => (other === name ? checked : selected.includes(other))))
          }
        />
      ))}
    </fieldset>
  );
}
