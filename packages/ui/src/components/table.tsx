import type { ComponentProps } from 'react';
import { cn } from '../utils/cn.util';

/** Separate borders, because collapsed ones do not move with a sticky heading. */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  return (
    <table
      className={cn('w-full border-separate border-spacing-0 text-left text-sm', className)}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      className={cn(
        'h-10 whitespace-nowrap border-b border-border bg-card px-4 align-middle text-2xs font-medium uppercase tracking-wider text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      className={cn(
        'border-b border-border px-4 py-3 align-middle [overflow-wrap:anywhere]',
        className,
      )}
      {...props}
    />
  );
}
