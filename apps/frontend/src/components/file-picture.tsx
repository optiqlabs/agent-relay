import { FilePreview, fileExtension, filePreview, type FileInfo } from '@agentrelay/shared';
import { File } from 'lucide-react';
import { previewAddress } from '../services/files.service';

/** A small version of a picture, or the type of any other file. */
export function FilePicture({ file }: { file: FileInfo }) {
  const extension = fileExtension(file.name);
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-accent text-2xs font-bold text-primary"
    >
      {filePreview(file) === FilePreview.Image ? (
        <img
          src={previewAddress(file.id)}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : extension.length > 0 && extension.length <= 5 ? (
        extension.toUpperCase()
      ) : (
        <File className="size-4" />
      )}
    </span>
  );
}
