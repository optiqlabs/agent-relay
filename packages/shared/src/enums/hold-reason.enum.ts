/** Why an agent with work in a thread is not woken yet. */
export enum HoldReason {
  /** It works on as many other threads as the owner allows. */
  Busy = 'busy',
  /** Other agents still work on what it asked them. */
  Answers = 'answers',
}
