import type { ReactNode } from 'react';

export interface AppDialogProps {
  title: string;
  /** Uses most of the window, for example to show a file. */
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}
