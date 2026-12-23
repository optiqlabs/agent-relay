import type { ThreadDetailsProps } from '../interfaces/thread-details-props.interface';
import { exportAddress } from '../services/threads.service';
import { AppDrawer } from './app-drawer';
import { BriefSection } from './brief-section';
import { LimitsSection } from './limits-section';
import { WakeLog } from './wake-log';
import './thread-details.css';

export function ThreadDetails({ detail, onChanged, onClose }: ThreadDetailsProps) {
  return (
    <AppDrawer title="Details" onClose={onClose}>
      <div className="details">
        <BriefSection threadId={detail.threadId} brief={detail.brief} onChanged={onChanged} />
        <LimitsSection detail={detail} onChanged={onChanged} />
        <WakeLog wakeUps={detail.wakeUps} />
        <section className="details__section">
          <h2 className="details__title">Copy</h2>
          <a href={exportAddress(detail.threadId)}>Download this thread as Markdown</a>
        </section>
      </div>
    </AppDrawer>
  );
}
