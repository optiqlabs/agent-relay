import type { ThreadDetailsProps } from '../interfaces/thread-details-props.interface';
import { exportAddress } from '../services/threads.service';
import { AppDrawer } from './app-drawer';
import { BriefSection } from './brief-section';
import { LimitsSection } from './limits-section';
import { WakeLog } from './wake-log';

export function ThreadDetails({ detail, onChanged, onClose }: ThreadDetailsProps) {
  return (
    <AppDrawer title="Details" onClose={onClose}>
      <div className="grid gap-8">
        <BriefSection threadId={detail.threadId} brief={detail.brief} onChanged={onChanged} />
        <LimitsSection detail={detail} onChanged={onChanged} />
        <WakeLog wakeUps={detail.wakeUps} />
        <section className="grid gap-3">
          <h2 className="font-bold tracking-tight">Copy</h2>
          <a className="link justify-self-start" href={exportAddress(detail.threadId)}>
            Download this thread as Markdown
          </a>
        </section>
      </div>
    </AppDrawer>
  );
}
