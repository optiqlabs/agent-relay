import { Button } from '@agentrelay/ui';
import { Check } from 'lucide-react';
import { useState } from 'react';
import type { CopyBlockProps } from '../interfaces/copy-block-props.interface';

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
    <div className="grid justify-items-start gap-2">
      <pre
        className="written scrollbar-none max-h-32 w-full overflow-auto rounded-lg border bg-muted px-3 py-2 font-sans text-xs"
        tabIndex={0}
      >
        {text}
      </pre>
      <Button size="sm" variant="outline" onClick={() => void copy()}>
        {state === 'copied' && <Check aria-hidden="true" />}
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
