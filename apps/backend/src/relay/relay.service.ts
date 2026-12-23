import { ErrorCode } from '@agentrelay/shared';
import { ack } from '../acks/acks.service.js';
import { decide } from '../approvals/approvals.service.js';
import { claimThread } from '../claims/claims.service.js';
import { threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { Actor, AgentActor } from '../interfaces/actor.interface.js';
import type { ClaimRequest } from '../interfaces/claim-request.interface.js';
import type { Decision } from '../interfaces/decision.interface.js';
import type { NewMessage } from '../interfaces/new-message.interface.js';
import type { PostResult } from '../interfaces/post-result.interface.js';
import type { WakeDependencies } from '../interfaces/wake-dependencies.interface.js';
import { postMessage } from '../messages/messages.service.js';
import { continueThread } from '../threads/threads.service.js';
import { closeDeliveries, wakeThread } from '../wake/wake.service.js';

/** The actions that can wake an agent. Each one is saved first; the wake-ups then run on their own. */
export class RelayService {
  private readonly wakes = new Set<Promise<void>>();

  constructor(private readonly deps: WakeDependencies) {}

  async post(actor: Actor, message: NewMessage): Promise<PostResult> {
    const result = await postMessage(this.deps.db, actor, message);
    this.wake(message.threadId);
    return result;
  }

  async ack(actor: Actor, request: { threadId: string; upTo: number }): Promise<void> {
    await ack(this.deps.db, actor, request);
    this.wake(request.threadId);
  }

  /** Answers an agent's request, and wakes the agent with the answer. */
  async decide(decision: Decision): Promise<PostResult> {
    return this.post({ type: ActorType.Owner }, await decide(this.deps.db, decision));
  }

  async claim(actor: AgentActor, request: ClaimRequest): Promise<{ until: Date }> {
    try {
      return await claimThread(this.deps.db, actor, request);
    } catch (error) {
      if (error instanceof RelayError && error.code === ErrorCode.Claimed) {
        await this.wakeAfterClaim(actor.id, request.threadId);
      }
      throw error;
    }
  }

  async continueThread(threadId: string): Promise<void> {
    await continueThread(this.deps.db, threadId);
    // A flagged agent gets another chance.
    await closeDeliveries(this.deps.db, { threadId });
    this.wake(threadId);
  }

  /** Waits for the wake-ups in progress. */
  async idle(): Promise<void> {
    await Promise.all(this.wakes);
  }

  /** An agent that another agent's claim turned away is woken again when that claim ends. */
  private async wakeAfterClaim(agentId: string, threadId: string): Promise<void> {
    const thread = await threads(this.deps.db).findOne({ _id: threadId });
    if (thread?.claim?.agentId === agentId) return;
    await closeDeliveries(this.deps.db, { threadId, agentId });
    this.wake(threadId);
  }

  private wake(threadId: string): void {
    const wake = wakeThread(this.deps, threadId)
      .catch((error: unknown) => {
        // The sweep tries again within a minute.
        console.error(`Waking thread ${threadId} failed`, error);
      })
      .finally(() => this.wakes.delete(wake));
    this.wakes.add(wake);
  }
}
