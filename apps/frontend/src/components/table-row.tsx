import { m } from 'motion/react';
import type { ReactNode } from 'react';

/** A row that moves to its new place when the table is sorted or another row goes. */
export function TableRow({ children }: { children: ReactNode }) {
  return (
    <m.tr
      layout="position"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="transition-colors hover:bg-muted/60 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3.5 max-md:gap-y-1 max-md:border-b max-md:px-4 max-md:py-3 max-md:last:border-0 md:[&:last-child>td]:border-0"
    >
      {children}
    </m.tr>
  );
}
