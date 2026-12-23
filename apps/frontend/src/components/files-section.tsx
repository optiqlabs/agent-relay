import type { FilesSectionProps } from '../interfaces/files-section-props.interface';
import { removeFile } from '../services/files.service';
import { fullTime } from '../utils/time.util';
import { FileLink } from './file-link';
import { RemoveButton } from './remove-button';

export function FilesSection({ files, onChanged }: FilesSectionProps) {
  return (
    <section className="details__section">
      <h2 className="details__title">Files</h2>
      {files.length === 0 && <p className="quiet">No files in this thread.</p>}
      <ul>
        {files.map((file) => (
          <li key={file.id} className="details__entry">
            <div className="details__row">
              <FileLink file={file} />
              <RemoveButton
                label={`Remove ${file.name}`}
                title={`Remove ${file.name}`}
                text="The file is deleted for good, for you and the agents."
                onRemove={async () => {
                  await removeFile(file.id);
                  await onChanged();
                }}
              />
            </div>
            <p className="quiet">
              From {file.from === 'owner' ? 'you' : file.from}, {fullTime(file.createdAt)}
              {file.seq === undefined && ', not sent yet'}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
