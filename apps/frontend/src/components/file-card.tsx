import { FilePreview, fileExtension, filePreview } from '@agentrelay/shared';
import { Download } from '@primeicons/react/download';
import { Eye } from '@primeicons/react/eye';
import { File } from '@primeicons/react/file';
import { Button } from '@primereact/ui/button';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import type { FileCardProps } from '../interfaces/file-card-props.interface';
import { downloadAddress, previewAddress } from '../services/files.service';
import { fileSize } from '../utils/size.util';
import { FileViewer } from './file-viewer';
import './file-card.css';

/** A file with a small picture of it, and buttons to look at it and to save it. */
export function FileCard({ file, note, children }: FileCardProps) {
  const { id, name, size, summary } = file;
  const [viewing, setViewing] = useState(false);
  const preview = filePreview(file);
  const extension = fileExtension(name);

  return (
    <div className="file-card">
      <span className="file-card__picture" aria-hidden="true">
        {preview === FilePreview.Image ? (
          <img src={previewAddress(id)} alt="" loading="lazy" />
        ) : extension.length > 0 && extension.length <= 5 ? (
          extension.toUpperCase()
        ) : (
          <File />
        )}
      </span>
      <div className="file-card__text">
        <strong>{name}</strong>
        {summary && <p>{summary}</p>}
        <p className="quiet">
          {fileSize(size)}
          {note && <>, {note}</>}
        </p>
      </div>
      <div className="file-card__actions">
        {preview && (
          <Button
            type="button"
            size="small"
            variant="text"
            severity="secondary"
            iconOnly
            title="View"
            aria-label={`View ${name}`}
            onClick={() => setViewing(true)}
          >
            <Eye />
          </Button>
        )}
        <Button
          as="a"
          size="small"
          variant="text"
          severity="secondary"
          iconOnly
          href={downloadAddress(id)}
          aria-label={`Download ${name}`}
          title="Download"
        >
          <Download />
        </Button>
        {children}
      </div>
      <AnimatePresence>
        {viewing && <FileViewer file={file} onClose={() => setViewing(false)} />}
      </AnimatePresence>
    </div>
  );
}
