import { Times } from '@primeicons/react/times';
import type { UseDrawerChangeEvent } from '@primereact/types/headless/drawer';
import { Button } from '@primereact/ui/button';
import { Drawer } from '@primereact/ui/drawer';
import { usePresence } from 'motion/react';
import type { AppDrawerProps } from '../interfaces/app-drawer-props.interface';

/** An open panel at the right side. Render it like a dialog. */
export function AppDrawer({ title, onClose, children }: AppDrawerProps) {
  const [isPresent, onGone] = usePresence();
  return (
    <Drawer.Root
      open={isPresent}
      position="right"
      onOpenChange={({ value }: UseDrawerChangeEvent) => !value && onClose()}
      onExitComplete={() => onGone?.()}
    >
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Popup style={{ width: 'min(420px, 100vw)' }}>
          <Drawer.Header>
            <Drawer.Title>{title}</Drawer.Title>
            <Drawer.Close
              as={Button}
              aria-label="Close"
              iconOnly
              rounded
              variant="text"
              severity="secondary"
            >
              <Times />
            </Drawer.Close>
          </Drawer.Header>
          <Drawer.Content>{children}</Drawer.Content>
        </Drawer.Popup>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
