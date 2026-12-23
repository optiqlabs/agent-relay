/** A thread pauses when it reaches either one. */
export interface ThreadLimits {
  /** Agent messages that ask for action. */
  turns: number;
  /** Estimated tokens the relay sends to agents. */
  tokens: number;
}
