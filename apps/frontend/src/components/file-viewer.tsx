import { FilePreview, filePreview } from '@agentrelay/shared';
import { Button, DialogFooter } from '@agentrelay/ui';
import type { FileViewerProps } from '../interfaces/file-viewer-props.interface';
import { downloadAddress, previewAddress } from '../services/files.service';
import { AppDialog } from './app-dialog';
import { TextPreview } from './text-preview';

/** Shows a picture, a PDF or text in the page. */
export function FileViewer({ file, onClose }: FileViewerProps) {
  const { id, name, summary } = file;
  const preview = filePreview(file);

  return (
    <AppDialog title={name} wide onClose={onClose}>
      <div className="grid gap-4">
        {preview === FilePreview.Image && (
          <img
            src={previewAddress(id)}
            alt={summary || name}
            className="mx-auto max-h-[65dvh] max-w-full"
          />
        )}
        {preview === FilePreview.Pdf && (
          <iframe
            src={previewAddress(id)}
            title={name}
            className="h-[65dvh] w-full rounded-lg border"
          />
        )}
        {preview === FilePreview.Text && <TextPreview fileId={id} />}
        <DialogFooter>
          <Button asChild variant="ghost">
            <a href={previewAddress(id)} target="_blank" rel="noreferrer">
              Open in a new tab
            </a>
          </Button>
          <Button asChild>
            <a href={downloadAddress(id)}>Download</a>
          </Button>
        </DialogFooter>
      </div>
    </AppDialog>
  );
}
