import { Times } from '@primeicons/react/times';
import type { UseDrawerChangeEvent } from '@primereact/types/headless/drawer';
import { Button } from '@primereact/ui/button';
import { Drawer } from '@primereact/ui/drawer';
import type { ThreadDetailsProps } from '../interfaces/thread-details-props.interface';
import { BriefSection } from './brief-section';
import { FilesSection } from './files-section';
import { LimitsSection } from './limits-section';
import { WakeLog } from './wake-log';
import './thread-details.css';

export function ThreadDetails({ detail, onChanged, onClose }: ThreadDetailsProps) {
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
            <Drawer.Title>Details</Drawer.Title>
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
          <Drawer.Content>
            <div className="details">
              <BriefSection threadId={detail.threadId} brief={detail.brief} onChanged={onChanged} />
              <LimitsSection detail={detail} onChanged={onChanged} />
              <FilesSection files={detail.files} />
              <WakeLog wakeUps={detail.wakeUps} />
            </div>
          </Drawer.Content>
        </Drawer.Popup>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
