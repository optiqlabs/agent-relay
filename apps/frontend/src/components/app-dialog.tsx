import { cn, Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@agentrelay/ui';
import { useOverlay } from '../hooks/use-overlay';
import type { AppDialogProps } from '../interfaces/app-dialog-props.interface';

/** An open dialog. Render it only while it should be visible, so its form starts empty. */
export function AppDialog({ title, wide = false, onClose, children }: AppDialogProps) {
  const { isPresent, focus } = useOverlay();
  return (
    <Dialog open={isPresent} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined} className={cn(wide && 'sm:max-w-5xl')} {...focus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <DialogBody>{children}</DialogBody>
      </DialogContent>
    </Dialog>
  );
}
