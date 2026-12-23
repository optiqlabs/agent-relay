import type { ReactNode } from 'react';

export interface AppDrawerProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}
