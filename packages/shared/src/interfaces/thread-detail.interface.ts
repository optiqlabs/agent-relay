import type { ThreadStatus } from '../enums/thread-status.enum.js';
import type { Brief } from './brief.interface.js';
import type { Hold } from './hold.interface.js';
import type { ThreadClaim } from './thread-claim.interface.js';
import type { ThreadFile } from './thread-file.interface.js';
import type { ThreadLimits } from './thread-limits.interface.js';
import type { ThreadMember } from './thread-member.interface.js';
import type { WakeUp } from './wake-up.interface.js';

/** Everything about a thread except its messages. */
export interface ThreadDetail {
  threadId: string;
  title: string;
  status: ThreadStatus;
  members: ThreadMember[];
  brief: Brief;
  limits: ThreadLimits;
  /** Used since the thread was opened or last continued. */
  used: ThreadLimits;
  /** The agents working on the thread now. */
  claims: ThreadClaim[];
  /** Agents with work here that are not woken yet, and why. */
  holds: Hold[];
  /** Newest first. */
  files: ThreadFile[];
  wakeUps: WakeUp[];
  createdAt: Date;
}
