import { Button, Sheet, SheetClose, SheetContent, SheetTitle } from '@agentrelay/ui';
import { X } from 'lucide-react';
import { useOverlay } from '../hooks/use-overlay';
import type { AppDrawerProps } from '../interfaces/app-drawer-props.interface';

/** An open panel at the right side. Render it like a dialog. */
export function AppDrawer({ title, onClose, children }: AppDrawerProps) {
  const { isPresent, focus } = useOverlay();
  return (
    <Sheet open={isPresent} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" aria-describedby={undefined} {...focus}>
        <div className="flex shrink-0 items-center justify-between gap-3 border-b px-4 pb-3 pt-safe sm:px-6">
          <SheetTitle>{title}</SheetTitle>
          <SheetClose asChild>
            <Button variant="ghost" size="icon" aria-label="Close">
              <X />
            </Button>
          </SheetClose>
        </div>
        <div className="scrollbar-none flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-safe sm:px-6">
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
