import { TableCell } from '@agentrelay/ui';
import type { ReactNode } from 'react';

/** The last cell of a row. */
export function ButtonsCell({ children }: { children: ReactNode }) {
  return (
    <TableCell className="whitespace-nowrap py-2 max-md:border-0 max-md:p-0">
      <div className="flex items-center justify-end gap-1">{children}</div>
    </TableCell>
  );
}
