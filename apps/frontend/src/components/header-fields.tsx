import { Plus } from '@primeicons/react/plus';
import { Times } from '@primeicons/react/times';
import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import type { ChangeEvent } from 'react';
import type { HeaderDraft } from '../interfaces/header-draft.interface';
import type { HeaderFieldsProps } from '../interfaces/header-fields-props.interface';
import './header-fields.css';

const MAX_HEADERS = 10;

/** The extra headers that go out with each wake-up. */
export function HeaderFields({ headers, onChange }: HeaderFieldsProps) {
  const change = (id: string, part: Partial<HeaderDraft>) =>
    onChange(headers.map((header) => (header.id === id ? { ...header, ...part } : header)));

  return (
    <fieldset className="header-fields">
      <legend>Extra headers (optional)</legend>
      {headers.map(({ id, name, value, saved }) => (
        <div key={id} className="header-fields__row">
          <InputText
            aria-label="Header name"
            required
            maxLength={100}
            placeholder="X-Api-Key"
            autoComplete="off"
            readOnly={saved}
            value={name}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              change(id, { name: event.currentTarget.value })
            }
          />
          <InputText
            aria-label={`Value of ${name || 'the header'}`}
            type="password"
            required={!saved}
            autoComplete="off"
            placeholder={saved ? 'Saved. Type to replace' : 'Value'}
            value={value}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              change(id, { value: event.currentTarget.value })
            }
          />
          <Button
            type="button"
            size="small"
            variant="text"
            iconOnly
            aria-label={`Remove the header ${name}`}
            onClick={() => onChange(headers.filter((header) => header.id !== id))}
          >
            <Times />
          </Button>
        </div>
      ))}
      {headers.length < MAX_HEADERS && (
        <Button
          type="button"
          size="small"
          variant="outlined"
          onClick={() =>
            onChange([...headers, { id: crypto.randomUUID(), name: '', value: '', saved: false }])
          }
        >
          <Plus aria-hidden="true" />
          Add header
        </Button>
      )}
    </fieldset>
  );
}
