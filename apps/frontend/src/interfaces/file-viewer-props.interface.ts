import type { FileInfo } from '@agentrelay/shared';

export interface FileViewerProps {
  file: FileInfo;
  onClose: () => void;
}
