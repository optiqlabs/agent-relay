import { m } from 'motion/react';
import type { ReactNode } from 'react';

/** A row that moves to its new place when the table is sorted or another row goes. */
export function TableRow({ children }: { children: ReactNode }) {
  return (
    <m.tr layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {children}
    </m.tr>
  );
}
