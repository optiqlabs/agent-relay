import { useAgents } from '../hooks/use-agents';
import type { FilesSectionProps } from '../interfaces/files-section-props.interface';
import { fullTime } from '../utils/time.util';
import { FileCard } from './file-card';
import { RemoveFileButton } from './remove-file-button';

/** The files of one thread with who sent them, each with a way to delete it. */
export function FilesSection({ files, onChanged }: FilesSectionProps) {
  const { nameOf } = useAgents();
  return (
    <ul className="grid gap-2">
      {files.map((file) => (
        <li key={file.id}>
          <FileCard
            file={file}
            note={
              <>
                from {nameOf(file.from)}, {fullTime(file.createdAt)}
                {file.seq === undefined && ', not sent yet'}
              </>
            }
          >
            <RemoveFileButton file={file} onChanged={onChanged} />
          </FileCard>
        </li>
      ))}
    </ul>
  );
}
