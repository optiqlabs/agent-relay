import type { Serialized, ThreadFile } from '@agentrelay/shared';
import type { FilesSectionProps } from '../interfaces/files-section-props.interface';
import { removeFile } from '../services/files.service';
import { fullTime } from '../utils/time.util';
import { useAgents } from '../hooks/use-agents';
import { FileCard } from './file-card';
import { RemoveButton } from './remove-button';

/** Files with who sent them, each with a way to delete it. */
export function FilesSection<T extends Serialized<ThreadFile>>({
  files,
  noteOf,
  onChanged,
}: FilesSectionProps<T>) {
  const { nameOf } = useAgents();
  return (
    <ul className="file-cards">
      {files.map((file) => (
        <li key={file.id}>
          <FileCard
            file={file}
            note={
              <>
                from {nameOf(file.from)}, {fullTime(file.createdAt)}
                {file.seq === undefined && ', not sent yet'}
                {noteOf?.(file)}
              </>
            }
          >
            <RemoveButton
              label={`Remove ${file.name}`}
              title={`Remove ${file.name}`}
              text="The file is deleted for good, for you and the agents."
              onRemove={async () => {
                await removeFile(file.id);
                await onChanged();
              }}
            />
          </FileCard>
        </li>
      ))}
    </ul>
  );
}
