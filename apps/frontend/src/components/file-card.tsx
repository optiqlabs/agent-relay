import type { FileCardProps } from '../interfaces/file-card-props.interface';
import { fileSize } from '../utils/size.util';
import { FileActions } from './file-actions';
import { FilePicture } from './file-picture';
import './file-card.css';

/** A file with a small picture of it, and buttons to look at it and to save it. */
export function FileCard({ file, note, children }: FileCardProps) {
  const { name, size, summary } = file;
  return (
    <div className="file-card">
      <FilePicture file={file} />
      <div className="file-card__text">
        <strong>{name}</strong>
        {summary && <p>{summary}</p>}
        <p className="quiet">
          {fileSize(size)}
          {note && <>, {note}</>}
        </p>
      </div>
      <div className="file-card__actions">
        <FileActions file={file} />
        {children}
      </div>
    </div>
  );
}
