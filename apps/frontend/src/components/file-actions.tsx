import { filePreview, type FileInfo } from '@agentrelay/shared';
import { Download } from '@primeicons/react/download';
import { Eye } from '@primeicons/react/eye';
import { Button } from '@primereact/ui/button';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { downloadAddress } from '../services/files.service';
import { FileViewer } from './file-viewer';

/** The buttons to look at a file and to save it. */
export function FileActions({ file }: { file: FileInfo }) {
  const { id, name } = file;
  const [viewing, setViewing] = useState(false);
  const preview = filePreview(file);

  return (
    <>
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
      <AnimatePresence>
        {viewing && <FileViewer file={file} onClose={() => setViewing(false)} />}
      </AnimatePresence>
    </>
  );
}
