import { FilePreview, fileExtension, filePreview, type FileInfo } from '@agentrelay/shared';
import { File } from '@primeicons/react/file';
import { previewAddress } from '../services/files.service';
import './file-picture.css';

/** A small version of a picture, or the type of any other file. */
export function FilePicture({ file }: { file: FileInfo }) {
  const extension = fileExtension(file.name);
  return (
    <span className="file-picture" aria-hidden="true">
      {filePreview(file) === FilePreview.Image ? (
        <img src={previewAddress(file.id)} alt="" loading="lazy" />
      ) : extension.length > 0 && extension.length <= 5 ? (
        extension.toUpperCase()
      ) : (
        <File />
      )}
    </span>
  );
}
