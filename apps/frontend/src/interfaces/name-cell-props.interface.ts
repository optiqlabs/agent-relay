import type { ReactNode } from 'react';

export interface NameCellProps {
  picture?: ReactNode;
  name: string;
  note?: string | undefined;
  /** True in a table without buttons, where a phone gives the name the whole line. */
  alone?: boolean;
}
