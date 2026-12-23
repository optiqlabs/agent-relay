import { Label } from '@agentrelay/ui';
import type { FieldProps } from '../interfaces/field-props.interface';

export function Field({ id, label, hint, children }: FieldProps) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="quiet">{hint}</p>}
    </div>
  );
}
