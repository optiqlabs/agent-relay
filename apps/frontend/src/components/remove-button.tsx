import { Button } from '@agentrelay/ui';
import { Trash2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { useState } from 'react';
import type { RemoveButtonProps } from '../interfaces/remove-button-props.interface';
import { ConfirmDialog } from './confirm-dialog';

const SECRET_HINT =
  'If it was a password or a key, replace it where it is used. If you archive to GitHub, the history there may still hold it.';

/** Deletes something for good, after a question. */
export function RemoveButton({ label, title, text, onRemove }: RemoveButtonProps) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Button
        className="-my-1.5"
        size="icon"
        variant="ghost"
        aria-label={label}
        onClick={() => setAsking(true)}
      >
        <Trash2 />
      </Button>
      <AnimatePresence>
        {asking && (
          <ConfirmDialog
            title={title}
            text={`${text} ${SECRET_HINT}`}
            action="Remove"
            onConfirm={async () => {
              await onRemove();
              setAsking(false);
            }}
            onClose={() => setAsking(false)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
