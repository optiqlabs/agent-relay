import type { FileInfo } from '@agentrelay/shared';
import type { ReactNode } from 'react';

export interface FileCardProps {
  file: FileInfo;
  /** A line under the name, such as who sent it. */
  note?: ReactNode;
  /** More buttons after View and Download. */
  children?: ReactNode;
}
