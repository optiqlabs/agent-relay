import { ActivityEvent, ErrorCode, type ThreadLimits } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { recordActivity } from '../activity/activity.service.js';
import { MAX_TOKEN_LIMIT, MAX_TURN_LIMIT } from '../constants/limits.js';
import { messages, threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import { RelayError } from '../errors/relay.error.js';
import type { ThreadRecord } from '../interfaces/thread-record.interface.js';

const CHARACTERS_PER_TOKEN = 4;

/** Agent messages that asked for action since the thread was opened or last continued. */
export async function countTurns(db: Db, thread: ThreadRecord): Promise<number> {
  return messages(db).countDocuments({
    threadId: thread._id,
    seq: { $gt: thread.turnsFromSeq },
    senderType: ActorType.Agent,
    action: true,
  });
}

export async function isOverLimit(db: Db, thread: ThreadRecord): Promise<boolean> {
  const { limits, tokensServed, tokensFrom } = thread;
  if (tokensServed - tokensFrom >= limits.tokens) return true;
  return (await countTurns(db, thread)) >= limits.turns;
}

/** Adds what an agent was just given. The relay cannot see what a model spends on its own. */
export async function countTokens(db: Db, threadId: string, texts: string[]): Promise<void> {
  const characters = texts.reduce((total, text) => total + text.length, 0);
  if (characters === 0) return;
  const tokensServed = Math.ceil(characters / CHARACTERS_PER_TOKEN);
  await threads(db).updateOne({ _id: threadId }, { $inc: { tokensServed } });
}

export async function setLimits(db: Db, threadId: string, limits: ThreadLimits): Promise<void> {
  requireRange('turns', limits.turns, MAX_TURN_LIMIT);
  requireRange('tokens', limits.tokens, MAX_TOKEN_LIMIT);
  const { turns, tokens } = limits;
  const result = await threads(db).updateOne(
    { _id: threadId },
    { $set: { limits: { turns, tokens } } },
  );
  if (result.matchedCount === 0) {
    throw new RelayError(ErrorCode.NotFound, 'There is no thread with this ID');
  }
  await recordActivity(db, ActivityEvent.LimitsChanged, threadId);
}

function requireRange(name: string, value: number, max: number): void {
  if (!Number.isInteger(value) || value < 1 || value > max) {
    throw new RelayError(ErrorCode.Invalid, `${name} must be a whole number from 1 to ${max}`);
  }
}
