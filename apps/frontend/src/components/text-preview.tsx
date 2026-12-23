import { useCallback } from 'react';
import { usePolled } from '../hooks/use-polled';
import { fetchText } from '../services/files.service';
import { ErrorNotice } from './error-notice';

export function TextPreview({ fileId }: { fileId: string }) {
  const load = useCallback(() => fetchText(fileId), [fileId]);
  const { data: text, error, reload } = usePolled(load);
  if (text === undefined) {
    return error ? (
      <ErrorNotice message={error} onRetry={() => void reload()} />
    ) : (
      <p className="quiet">Loading…</p>
    );
  }
  return (
    <pre className="file-viewer__text" tabIndex={0}>
      {text}
    </pre>
  );
}
