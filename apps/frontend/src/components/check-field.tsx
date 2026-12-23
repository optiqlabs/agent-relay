import { Check } from '@primeicons/react/check';
import type { UseCheckboxChangeEvent } from '@primereact/types/headless/checkbox';
import { Checkbox } from '@primereact/ui/checkbox';
import { useId } from 'react';
import type { CheckFieldProps } from '../interfaces/check-field-props.interface';
import './check-field.css';

export function CheckField({ label, checked, onChange }: CheckFieldProps) {
  const id = useId();
  return (
    <span className="check-field">
      <Checkbox.Root
        inputId={id}
        checked={checked}
        onCheckedChange={(event: UseCheckboxChangeEvent) => onChange(event.checked === true)}
      >
        <Checkbox.Box>
          <Checkbox.Indicator match="checked">
            <Check />
          </Checkbox.Indicator>
        </Checkbox.Box>
      </Checkbox.Root>
      <label htmlFor={id}>{label}</label>
    </span>
  );
}
