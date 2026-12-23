import type { ReactNode } from 'react';

export interface PageProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  /** Buttons at the right end of the header. */
  actions?: ReactNode;
  children: ReactNode;
}
