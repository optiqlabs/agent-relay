import { Button, Input } from '@agentrelay/ui';
import { Plus, X } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { HeaderDraft } from '../interfaces/header-draft.interface';
import type { HeaderFieldsProps } from '../interfaces/header-fields-props.interface';

const MAX_HEADERS = 10;

/** The extra headers that go out with each wake-up. */
export function HeaderFields({ headers, onChange }: HeaderFieldsProps) {
  const change = (id: string, part: Partial<HeaderDraft>) =>
    onChange(headers.map((header) => (header.id === id ? { ...header, ...part } : header)));

  return (
    <fieldset className="grid justify-items-start gap-2">
      <legend className="pb-2 text-xs font-bold text-foreground/80">
        Extra headers (optional)
      </legend>
      {headers.map(({ id, name, value, saved }) => (
        <div
          key={id}
          className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 max-sm:[&>:first-child]:col-span-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
        >
          <Input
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
          <Input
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
            size="icon"
            variant="ghost"
            aria-label={`Remove the header ${name}`}
            onClick={() => onChange(headers.filter((header) => header.id !== id))}
          >
            <X />
          </Button>
        </div>
      ))}
      {headers.length < MAX_HEADERS && (
        <Button
          type="button"
          size="sm"
          variant="outline"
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
