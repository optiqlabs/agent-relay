import type { FileInfo } from '@agentrelay/shared';
import { removeFile } from '../services/files.service';
import { RemoveButton } from './remove-button';

export function RemoveFileButton(props: { file: FileInfo; onChanged: () => Promise<void> }) {
  const { file, onChanged } = props;
  return (
    <RemoveButton
      label={`Remove ${file.name}`}
      title={`Remove ${file.name}`}
      text="The file is deleted for good, for you and the agents."
      onRemove={async () => {
        await removeFile(file.id);
        await onChanged();
      }}
    />
  );
}
