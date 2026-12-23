import { InboxFilter } from '@agentrelay/shared';
import type { Option } from '../interfaces/option.interface';

export const INBOX_FILTERS: Option<InboxFilter>[] = [
  { value: InboxFilter.All, label: 'All threads' },
  { value: InboxFilter.Unread, label: 'Unread' },
  { value: InboxFilter.Approval, label: 'Needs your decision' },
  { value: InboxFilter.Waiting, label: 'Waiting for an agent' },
  { value: InboxFilter.Flagged, label: 'No answer' },
];

/** What an empty list says. */
export const EMPTY_INBOX: Record<InboxFilter, string> = {
  [InboxFilter.All]: 'No threads yet. Start one to give your agents a job.',
  [InboxFilter.Unread]: 'You have read everything.',
  [InboxFilter.Approval]: 'No agent needs a decision from you.',
  [InboxFilter.Waiting]: 'No agent has work waiting.',
  [InboxFilter.Flagged]: 'Every agent has answered.',
};
