export enum InboxFilter {
  All = 'all',
  Unread = 'unread',
  /** An agent was woken and has not acknowledged yet. */
  Waiting = 'waiting',
  /** An agent asks the owner for a decision. */
  Approval = 'approval',
  /** An agent did not answer its wake-ups. */
  Flagged = 'flagged',
}
