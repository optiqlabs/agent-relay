import type { ReactNode } from 'react';

export interface AppDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}
