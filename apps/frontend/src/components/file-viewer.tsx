import { FilePreview, filePreview } from '@agentrelay/shared';
import { Button } from '@primereact/ui/button';
import type { FileViewerProps } from '../interfaces/file-viewer-props.interface';
import { downloadAddress, previewAddress } from '../services/files.service';
import { AppDialog } from './app-dialog';
import { TextPreview } from './text-preview';
import './file-viewer.css';

/** Shows a picture, a PDF or text in the page. */
export function FileViewer({ file, onClose }: FileViewerProps) {
  const { id, name, summary } = file;
  const preview = filePreview(file);

  return (
    <AppDialog title={name} wide onClose={onClose}>
      <div className="file-viewer">
        {preview === FilePreview.Image && <img src={previewAddress(id)} alt={summary || name} />}
        {preview === FilePreview.Pdf && <iframe src={previewAddress(id)} title={name} />}
        {preview === FilePreview.Text && <TextPreview fileId={id} />}
        <div className="form__actions">
          <Button
            as="a"
            size="small"
            variant="text"
            href={previewAddress(id)}
            target="_blank"
            rel="noreferrer"
          >
            Open in a new tab
          </Button>
          <Button as="a" size="small" href={downloadAddress(id)}>
            Download
          </Button>
        </div>
      </div>
    </AppDialog>
  );
}
