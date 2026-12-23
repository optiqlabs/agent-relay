import { cn, TableCell } from '@agentrelay/ui';
import type { TextCellProps } from '../interfaces/text-cell-props.interface';

/** Any cell between the name and the buttons. A phone shows them all on the second line. */
export function TextCell({ quiet = false, children }: TextCellProps) {
  return (
    <TableCell
      className={cn(
        'empty:max-md:hidden max-md:order-1 max-md:border-0 max-md:p-0 max-md:text-xs',
        quiet && 'whitespace-nowrap text-xs tabular-nums text-muted-foreground',
      )}
    >
      {children}
    </TableCell>
  );
}
