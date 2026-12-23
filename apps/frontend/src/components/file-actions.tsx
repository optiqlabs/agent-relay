import { filePreview, type FileInfo } from '@agentrelay/shared';
import { Button } from '@agentrelay/ui';
import { Download, Eye } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import { downloadAddress } from '../services/files.service';
import { FileViewer } from './file-viewer';

/** The buttons to look at a file and to save it. */
export function FileActions({ file }: { file: FileInfo }) {
  const { id, name } = file;
  const [viewing, setViewing] = useState(false);

  return (
    <>
      {filePreview(file) && (
        <Button
          size="icon"
          variant="ghost"
          title="View"
          aria-label={`View ${name}`}
          onClick={() => setViewing(true)}
        >
          <Eye />
        </Button>
      )}
      <Button asChild size="icon" variant="ghost">
        <a href={downloadAddress(id)} aria-label={`Download ${name}`} title="Download">
          <Download />
        </a>
      </Button>
      <AnimatePresence>
        {viewing && <FileViewer file={file} onClose={() => setViewing(false)} />}
      </AnimatePresence>
    </>
  );
}
