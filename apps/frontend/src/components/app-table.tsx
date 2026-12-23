import { cn, Table, TableHead } from '@agentrelay/ui';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import type { AppTableProps } from '../interfaces/app-table-props.interface';
import type { SortOrder } from '../interfaces/sort-order.interface';
import { nextOrder, sortRows } from '../utils/sort.util';

/** A table over the full width of the page. On a phone each row becomes a short block. */
export function AppTable<T extends { id: string }>(props: AppTableProps<T>) {
  const { label, columns, rows, children } = props;
  const [order, setOrder] = useState<SortOrder>();

  return (
    <div className="rounded-xl border bg-card">
      <Table aria-label={label} className="max-md:block">
        <thead className="max-md:hidden">
          <tr>
            {columns.map((column, index) => {
              const { sortBy } = column;
              const sorted = sortBy !== undefined && order?.field === sortBy;
              const direction = order?.descending ? 'descending' : 'ascending';
              const Arrow = order?.descending ? ArrowDown : ArrowUp;
              return (
                <TableHead
                  key={column.label}
                  aria-sort={sorted ? direction : undefined}
                  className={cn(
                    'sticky top-0 z-10 first:rounded-tl-xl last:rounded-tr-xl',
                    // Tables on the same page start their second column at the same place.
                    index === 0 && 'w-[30%]',
                    column.hasButtons && 'w-px text-right',
                  )}
                >
                  {sortBy ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-sm uppercase tracking-wider transition-colors hover:text-foreground"
                      onClick={() => setOrder(nextOrder(order, sortBy))}
                    >
                      {column.label}
                      <Arrow className={cn('size-3', !sorted && 'invisible')} aria-hidden />
                    </button>
                  ) : (
                    column.label
                  )}
                </TableHead>
              );
            })}
          </tr>
        </thead>
        <tbody className="max-md:block">{sortRows(rows, order).map(children)}</tbody>
      </Table>
    </div>
  );
}
