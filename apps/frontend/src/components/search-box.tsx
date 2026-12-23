import { Search } from '@primeicons/react/search';
import { Times } from '@primeicons/react/times';
import { Button } from '@primereact/ui/button';
import { InputText } from '@primereact/ui/inputtext';
import {
  useEffect,
  useRef,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import type { SearchBoxProps } from '../interfaces/search-box-props.interface';
import './search-box.css';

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
    <search className="search-box">
      <Search className="search-box__icon" aria-hidden="true" />
      <InputText
        ref={input}
        type="text"
        enterKeyHint="search"
        aria-label="Search threads, messages and files"
        placeholder="Search threads, messages, files"
        maxLength={200}
        value={value}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.currentTarget.value)}
        onKeyDown={(event: ReactKeyboardEvent) => event.key === 'Escape' && onChange('')}
      />
      {value && (
        <Button
          className="search-box__clear"
          size="small"
          variant="text"
          iconOnly
          aria-label="Clear the search"
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <Times />
        </Button>
      )}
    </search>
  );
}
