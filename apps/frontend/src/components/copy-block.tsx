import { Button } from '@primereact/ui/button';
import { useState } from 'react';
import type { CopyBlockProps } from '../interfaces/copy-block-props.interface';
import './copy-block.css';

/** Text that the owner pastes into another app. */
export function CopyBlock({ action, text }: CopyBlockProps) {
  const [state, setState] = useState<'ready' | 'copied' | 'failed'>('ready');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <div className="copy-block">
      <pre className="copy-block__text pre" tabIndex={0}>
        {text}
      </pre>
      <Button size="small" variant="outlined" onClick={() => void copy()}>
        {state === 'copied' ? 'Copied' : action}
      </Button>
      {state === 'failed' && (
        <p className="quiet" role="alert">
          The browser blocked copying. Select the text and copy it yourself.
        </p>
      )}
    </div>
  );
}
