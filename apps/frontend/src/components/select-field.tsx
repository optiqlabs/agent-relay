import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@agentrelay/ui';
import type { SelectFieldProps } from '../interfaces/select-field-props.interface';

// The component keeps an empty value for itself, so every value gets a character in front.
const toItem = (value: string) => `=${value}`;

/** Picks one option. The label is read out and not shown. */
export function SelectField<T extends string>(props: SelectFieldProps<T>) {
  const { label, value, options, onChange } = props;
  return (
    <Select value={toItem(value)} onValueChange={(item) => onChange(item.slice(1) as T)}>
      <SelectTrigger aria-label={label} className="h-8 px-2.5 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={toItem(option.value)}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
