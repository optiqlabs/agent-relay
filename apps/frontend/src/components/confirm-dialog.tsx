import { Button, DialogFooter } from '@agentrelay/ui';
import { useAction } from '../hooks/use-action';
import type { ConfirmDialogProps } from '../interfaces/confirm-dialog-props.interface';
import { AppDialog } from './app-dialog';
import { ErrorNotice } from './error-notice';

export function ConfirmDialog({ title, text, action, onConfirm, onClose }: ConfirmDialogProps) {
  const { busy, error, run } = useAction();
  return (
    <AppDialog title={title} onClose={onClose}>
      <div className="form">
        <p>{text}</p>
        <ErrorNotice message={error} />
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={busy} onClick={() => void run(onConfirm)}>
            {action}
          </Button>
        </DialogFooter>
      </div>
    </AppDialog>
  );
}
