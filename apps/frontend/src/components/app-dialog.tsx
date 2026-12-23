import { Times } from '@primeicons/react/times';
import type { UseDialogChangeEvent } from '@primereact/types/headless/dialog';
import { Button } from '@primereact/ui/button';
import { Dialog } from '@primereact/ui/dialog';
import type { AppDialogProps } from '../interfaces/app-dialog-props.interface';

/** An open dialog. Render it only while it should be visible, so its form starts empty. */
export function AppDialog({ title, wide = false, onClose, children }: AppDialogProps) {
  return (
    <Dialog.Root open modal onOpenChange={({ value }: UseDialogChangeEvent) => !value && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Popup style={{ width: `min(${wide ? 60 : 36}rem, calc(100vw - 24px))` }}>
            <Dialog.Header>
              <Dialog.Title>{title}</Dialog.Title>
              <Dialog.HeaderActions>
                <Dialog.Close
                  as={Button}
                  aria-label="Close"
                  iconOnly
                  rounded
                  variant="text"
                  severity="secondary"
                >
                  <Times />
                </Dialog.Close>
              </Dialog.HeaderActions>
            </Dialog.Header>
            <Dialog.Content>{children}</Dialog.Content>
          </Dialog.Popup>
        </Dialog.Positioner>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
