import type { HoldReason } from '../enums/hold-reason.enum.js';

export interface Hold {
  agentId: string;
  reason: HoldReason;
}
