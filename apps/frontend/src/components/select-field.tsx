import { ChevronDown } from '@primeicons/react/chevron-down';
import type { UseSelectValueChangeEvent } from '@primereact/types/headless/select';
import { Select } from '@primereact/ui/select';
import type { SelectFieldProps } from '../interfaces/select-field-props.interface';

/** Picks one option. The label is read out and not shown. */
export function SelectField<T extends string>(props: SelectFieldProps<T>) {
  const { label, value, options, onChange } = props;
  return (
    <Select.Root
      value={value}
      options={options}
      optionLabel="label"
      optionValue="value"
      onValueChange={(event: UseSelectValueChangeEvent) => onChange(event.value as T)}
    >
      <Select.Trigger aria-label={label}>
        <Select.Value>{options.find((option) => option.value === value)?.label}</Select.Value>
        <Select.Indicator>
          <ChevronDown />
        </Select.Indicator>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner>
          <Select.Popup>
            <Select.List>
              {options.map((option, index) => (
                <Select.Option key={option.value} index={index} uKey={option.value}>
                  {option.label}
                </Select.Option>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
