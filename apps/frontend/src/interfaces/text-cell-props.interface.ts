import type { ReactNode } from 'react';

export interface TextCellProps {
  /** For times and sizes, which stay on one line. */
  quiet?: boolean;
  children: ReactNode;
}
