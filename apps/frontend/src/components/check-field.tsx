import { Checkbox } from '@agentrelay/ui';
import { useId } from 'react';
import type { CheckFieldProps } from '../interfaces/check-field-props.interface';

export function CheckField({ label, checked, onChange }: CheckFieldProps) {
  const id = useId();
  return (
    <span className="inline-flex min-h-7 items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <label htmlFor={id} className="inline-flex cursor-pointer items-center">
        {label}
      </label>
    </span>
  );
}
