import { Button, Input } from '@agentrelay/ui';
import { Search, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { SearchBoxProps } from '../interfaces/search-box-props.interface';

/** Finds things while the owner types. The "/" key moves to it from anywhere on the page. */
export function SearchBox({ value, onChange }: SearchBoxProps) {
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focus = (event: KeyboardEvent) => {
      const isTyping = (event.target as HTMLElement).closest('input, textarea, [role="dialog"]');
      if (event.key !== '/' || event.ctrlKey || event.metaKey || isTyping) return;
      event.preventDefault();
      input.current?.focus();
    };
    document.addEventListener('keydown', focus);
    return () => document.removeEventListener('keydown', focus);
  }, []);

  return (
    <search className="relative min-w-0 flex-1">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        ref={input}
        type="text"
        enterKeyHint="search"
        aria-label="Search threads, messages and files"
        placeholder="Search"
        maxLength={200}
        className="px-9"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => event.key === 'Escape' && onChange('')}
      />
      {value && (
        <Button
          size="icon"
          variant="ghost"
          className="absolute inset-y-0 right-0.5 my-auto"
          aria-label="Clear the search"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <X />
        </Button>
      )}
    </search>
  );
}
