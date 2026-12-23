import { Times } from '@primeicons/react/times';
import type { UseDrawerChangeEvent } from '@primereact/types/headless/drawer';
import { Button } from '@primereact/ui/button';
import { Drawer } from '@primereact/ui/drawer';
import type { AppDrawerProps } from '../interfaces/app-drawer-props.interface';

/** An open panel at the right side. Render it only while it should be visible. */
export function AppDrawer({ title, onClose, children }: AppDrawerProps) {
  return (
    <Drawer.Root
      open
      position="right"
      onOpenChange={({ value }: UseDrawerChangeEvent) => !value && onClose()}
    >
      <Drawer.Portal>
        <Drawer.Backdrop />
        <Drawer.Popup style={{ width: 'min(480px, 100vw)' }}>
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
