import { ErrorCode, type ThreadDetail } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { latestBrief } from '../briefs/briefs.service.js';
import { listLiveClaims } from '../claims/claims.service.js';
import { WAKE_LOG_SIZE } from '../constants/limits.js';
import { findCursor } from '../cursors/cursors.service.js';
import { deliveries, threads } from '../database/collections.js';
import { RelayError } from '../errors/relay.error.js';
import { listThreadFiles } from '../files/files.service.js';
import { listHolds } from '../wake/wake-rules.js';
import { countTurns } from './thread-limits.service.js';

/** What the owner sees about a thread beside its messages. */
export async function describeThread(db: Db, threadId: string): Promise<ThreadDetail> {
  const thread = await threads(db).findOne({ _id: threadId });
  if (!thread) throw new RelayError(ErrorCode.NotFound, 'There is no thread with this ID');

  const now = new Date();
  const [brief, turns, members, files, wakes, holds] = await Promise.all([
    latestBrief(db, threadId),
    countTurns(db, thread),
    Promise.all(
      thread.memberIds.map(async (id) => {
        const { readSeq, ackSeq } = await findCursor(db, threadId, id);
        return { id, readSeq, ackSeq };
      }),
    ),
    listThreadFiles(db, threadId),
    deliveries(db).find({ threadId }).sort({ createdAt: -1 }).limit(WAKE_LOG_SIZE).toArray(),
    listHolds(db, thread, now),
  ]);

  return {
    threadId,
    title: thread.title,
    status: thread.status,
    members,
    brief,
    limits: thread.limits,
    used: { turns, tokens: thread.tokensServed - thread.tokensFrom },
    claims: listLiveClaims(thread, now),
    holds,
    files,
    wakeUps: wakes.map(({ _id, agentId, seq, status, attempts, lastAttemptAt, lastResult }) => ({
      id: _id,
      agentId,
      seq,
      status,
      attempts,
      lastAttemptAt,
      ...(lastResult && { lastResult }),
    })),
    createdAt: thread.createdAt,
  };
}
