/** What an agent's app answered to a wake-up. */
export interface WakeResult {
  ok: boolean;
  /** Such as "HTTP 200". */
  text: string;
  at: Date;
}
