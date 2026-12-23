import { Paperclip } from '@primeicons/react/paperclip';
import { Times } from '@primeicons/react/times';
import { Button } from '@primereact/ui/button';
import { useRef, type ChangeEvent } from 'react';
import { useAction } from '../hooks/use-action';
import type { AttachmentsProps } from '../interfaces/attachments-props.interface';
import { removeFile, uploadFile } from '../services/files.service';
import { ErrorNotice } from './error-notice';
import { FileCard } from './file-card';
import './attachments.css';

/** The files that go out with the next message. */
export function Attachments({ threadId, files, onChanged }: AttachmentsProps) {
  const input = useRef<HTMLInputElement>(null);
  const { busy, error, run } = useAction();

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const picked = [...(event.currentTarget.files ?? [])];
    // Lets the same file be picked again after it was removed.
    event.currentTarget.value = '';
    void run(async () => {
      try {
        for (const file of picked) await uploadFile(threadId, file);
      } finally {
        await onChanged();
      }
    });
  }

  const remove = (fileId: string) =>
    run(async () => {
      await removeFile(fileId);
      await onChanged();
    });

  return (
    <div className="attachments">
      {files.length > 0 && (
        <ul className="file-cards" aria-label="Files to send">
          {files.map((file) => (
            <li key={file.id}>
              <FileCard file={file}>
                <Button
                  type="button"
                  size="small"
                  variant="text"
                  iconOnly
                  aria-label={`Remove ${file.name}`}
                  disabled={busy}
                  onClick={() => void remove(file.id)}
                >
                  <Times />
                </Button>
              </FileCard>
            </li>
          ))}
        </ul>
      )}
      <ErrorNotice message={error} />
      <input ref={input} type="file" multiple hidden aria-label="Files" onChange={onPick} />
      <Button
        type="button"
        size="small"
        variant="text"
        severity="secondary"
        disabled={busy}
        onClick={() => input.current?.click()}
      >
        <Paperclip aria-hidden="true" />
        {busy ? 'Adding…' : 'Add files'}
      </Button>
    </div>
  );
}
