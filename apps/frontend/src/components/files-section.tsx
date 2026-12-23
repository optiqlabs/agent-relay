import type { FilesSectionProps } from '../interfaces/files-section-props.interface';
import { fullTime } from '../utils/time.util';
import { FileLink } from './file-link';

export function FilesSection({ files }: FilesSectionProps) {
  return (
    <section className="details__section">
      <h2 className="details__title">Files</h2>
      {files.length === 0 && <p className="quiet">No files in this thread.</p>}
      <ul>
        {files.map((file) => (
          <li key={file.id} className="details__entry">
            <FileLink file={file} />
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
