import { HoldReason } from '@agentrelay/shared';

/** Follows the agent's name. */
export const HOLD_LABELS: Record<HoldReason, string> = {
  [HoldReason.Busy]: 'is busy with another thread and comes here next',
  [HoldReason.Answers]: 'is woken once everyone it asked has answered',
};
