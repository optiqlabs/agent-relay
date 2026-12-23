/** All that a wake-up carries. The agent fetches the content itself. */
export interface WakePointer {
  event_id: string;
  /** Who is woken, for apps that hold the connectors of several agents. */
  agent: string;
  thread_id: string;
  seq: number;
}

/** Sent by the owner's button to check the way to the agent and back. */
export interface WakeTest {
  event_id: string;
  agent: string;
  test: true;
}
