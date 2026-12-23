import { Label } from '@primereact/ui/label';
import type { FieldProps } from '../interfaces/field-props.interface';
import './field.css';

export function Field({ id, label, hint, children }: FieldProps) {
  return (
    <div className="field">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}
