import type { Serialized, ThreadFile } from '@agentrelay/shared';

export interface FilesSectionProps {
  files: Serialized<ThreadFile[]>;
  onChanged: () => Promise<void>;
}
