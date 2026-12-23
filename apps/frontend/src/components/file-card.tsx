import type { FileCardProps } from '../interfaces/file-card-props.interface';
import { fileSize } from '../utils/size.util';
import { FileActions } from './file-actions';
import { FilePicture } from './file-picture';

/** A file with a small picture of it, and buttons to look at it and to save it. */
export function FileCard({ file, note, children }: FileCardProps) {
  const { name, size, summary } = file;
  return (
    <div className="flex max-w-lg items-center gap-3 rounded-xl border bg-card p-2">
      <FilePicture file={file} />
      <div className="min-w-0 flex-1 text-xs [overflow-wrap:anywhere]">
        <strong className="text-sm font-semibold">{name}</strong>
        {summary && <p>{summary}</p>}
        <p className="text-muted-foreground">
          {fileSize(size)}
          {note && <>, {note}</>}
        </p>
      </div>
      <div className="flex items-center">
        <FileActions file={file} />
        {children}
      </div>
    </div>
  );
}
