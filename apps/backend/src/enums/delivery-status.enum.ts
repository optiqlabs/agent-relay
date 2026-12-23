export enum DeliveryStatus {
  /** The agent was woken and has not acknowledged yet. */
  Outstanding = 'outstanding',
  /** The agent never answered. The owner has to look. */
  Flagged = 'flagged',
  Closed = 'closed',
}
