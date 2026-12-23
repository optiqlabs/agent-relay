import type { Serialized, ThreadFile } from '@agentrelay/shared';
import type { ReactNode } from 'react';

export interface FilesSectionProps<T extends Serialized<ThreadFile> = Serialized<ThreadFile>> {
  files: T[];
  /** More to say about a file, such as its thread. */
  noteOf?: (file: T) => ReactNode;
  onChanged: () => Promise<void>;
}
