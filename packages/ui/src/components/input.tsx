import type { ComponentProps } from 'react';
import { cn } from '../utils/cn.util';

/** 16px on phones, because they zoom into a field with smaller text. */
export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'flex h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 py-1 text-base shadow-control transition-colors sm:h-9 sm:text-sm',
        'placeholder:text-muted-foreground read-only:bg-muted',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}
