import type { ReactNode } from 'react';
import type { TableColumn } from './table-column.interface';

export interface AppTableProps<T extends { id: string }> {
  /** What the table lists, for screen readers. */
  label: string;
  columns: TableColumn[];
  rows: T[];
  /** One TableRow for each entry, with a cell for each column and one for the buttons. */
  children: (row: T) => ReactNode;
}
