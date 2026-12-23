import { TableCell } from '@agentrelay/ui';
import type { NameCellProps } from '../interfaces/name-cell-props.interface';

/** The first cell of a row: a picture, the name and a line about it. */
export function NameCell({ picture, name, note, alone = false }: NameCellProps) {
  return (
    <TableCell
      className={`max-md:border-0 max-md:p-0 ${alone ? 'max-md:basis-full' : 'max-md:flex-[1_1_calc(100%-150px)]'}`}
    >
      <div className="flex items-center gap-3">
        {picture}
        <div className="min-w-0">
          <strong className="font-semibold">{name}</strong>
          {note && <p className="quiet">{note}</p>}
        </div>
      </div>
    </TableCell>
  );
}
