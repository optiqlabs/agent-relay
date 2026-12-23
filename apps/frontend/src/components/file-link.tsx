import { File } from '@primeicons/react/file';
import type { FileLinkProps } from '../interfaces/file-link-props.interface';
import { downloadAddress } from '../services/files.service';
import { fileSize } from '../utils/size.util';
import './file-link.css';

export function FileLink({ file: { id, name, size, summary } }: FileLinkProps) {
  return (
    <span className="file-link">
      <File aria-hidden="true" />
      <span>
        <a href={downloadAddress(id)}>{name}</a>{' '}
        <span className="quiet">
          {fileSize(size)}
          {summary && `, ${summary}`}
        </span>
      </span>
    </span>
  );
}
