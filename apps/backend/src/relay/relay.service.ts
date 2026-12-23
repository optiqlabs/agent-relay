import { ack } from '../acks/acks.service.js';
import { decide } from '../approvals/approvals.service.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { Decision } from '../interfaces/decision.interface.js';
import type { NewMessage } from '../interfaces/new-message.interface.js';
import type { PostResult } from '../interfaces/post-result.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import { postMessage } from '../messages/messages.service.js';
import { continueThread } from '../threads/threads.service.js';
import { closeDeliveries, wakeForNextJob, wakeThread } from '../wake/wake.service.js';

/** The actions that can wake an agent. Each one is saved first; the wake-ups then run on their own. */
export class RelayService {
  private readonly wakes = new Set<Promise<void>>();

  constructor(private readonly deps: WakeDependencies) {}

  async post(actor: Actor, message: NewMessage): Promise<PostResult> {
    const result = await postMessage(this.deps.db, actor, message);
    this.wakeAfter(actor, message.threadId);
    return result;
  }

  async ack(actor: Actor, request: { threadId: string; upTo: number }): Promise<void> {
    await ack(this.deps.db, actor, request);
    this.wakeAfter(actor, request.threadId);
  }

  /** Answers an agent's request, and wakes the agent with the answer. */
  async decide(decision: Decision): Promise<PostResult> {
    return this.post({ type: ActorType.Owner }, await decide(this.deps.db, decision));
  }

  async continueThread(threadId: string): Promise<void> {
    await continueThread(this.deps.db, threadId);
    // A flagged agent gets another chance.
    await closeDeliveries(this.deps.db, { threadId });
    this.run(threadId, () => wakeThread(this.deps, threadId));
  }

  /** Waits for the wake-ups in progress. */
  async idle(): Promise<void> {
    await Promise.all(this.wakes);
  }

  /** An agent that finished a job may have others waiting. */
  private wakeAfter(actor: Actor, threadId: string): void {
    this.run(threadId, async () => {
      await wakeThread(this.deps, threadId);
      if (actor.type === ActorType.Agent) await wakeForNextJob(this.deps, actor.id);
    });
  }

  private run(threadId: string, wake: () => Promise<void>): void {
    const running = wake()
      .catch((error: unknown) => {
        // The sweep tries again within a minute.
        console.error(`Waking thread ${threadId} failed`, error);
      })
      .finally(() => this.wakes.delete(running));
    this.wakes.add(running);
  }
}
