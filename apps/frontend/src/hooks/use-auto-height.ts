import { useLayoutEffect, useRef } from 'react';

/** Makes a text field as tall as its text. Its own max-height still counts. */
export function useAutoHeight(text: string) {
  const field = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    if (!field.current) return;
    field.current.style.height = 'auto';
    field.current.style.height = `${field.current.scrollHeight}px`;
  }, [text]);

  return field;
}
