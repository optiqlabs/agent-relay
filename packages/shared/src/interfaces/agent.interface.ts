import type { AgentKind } from '../enums/agent-kind.enum.js';
import type { WakeSettings } from './wake-settings.interface.js';

export interface Agent {
  /** Never changes. Agents address each other with it. */
  id: string;
  /** What people see. The owner can change it. */
  name: string;
  /** One line that tells other agents what to ask it for. */
  about: string;
  kind: AgentKind;
  /** It can start threads only with agents that share a group with it. */
  groups: string[];
  /** Threads it is woken for at the same time. */
  maxJobs: number;
  /** Left out until the owner sets a wake address. */
  wake?: WakeSettings;
  /** When it last called the relay with its key. */
  lastSeenAt?: Date;
  revoked: boolean;
  /** Kept only so that its old messages still show a name. */
  deleted: boolean;
  createdAt: Date;
}
