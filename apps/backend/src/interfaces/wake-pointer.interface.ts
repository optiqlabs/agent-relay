/** All that a wake-up carries. The agent fetches the content itself. */
export interface WakePointer {
  event_id: string;
  thread_id: string;
  seq: number;
}
