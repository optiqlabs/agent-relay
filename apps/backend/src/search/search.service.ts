import type { SearchHit } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { MAX_QUERY_LENGTH, SEARCH_SIZE } from '../constants/limits.js';
import { messages, threads } from '../database/collections.js';
import { ActorType } from '../enums/actor-type.enum.js';
import type { Actor } from '../interfaces/actor.interface.js';
import type { MessageRecord } from '../interfaces/message-record.interface.js';
import { listTitles } from '../threads/thread-titles.js';
import { snippetAround } from '../utils/snippet.util.js';
import { requireText } from '../utils/validation.util.js';

/** Searches message text in the threads the actor can see, best match first. */
export async function search(
  db: Db,
  actor: Actor,
  { query }: { query: string },
): Promise<SearchHit[]> {
  requireText('query', query, MAX_QUERY_LENGTH);

  const scope =
    actor.type === ActorType.Agent
      ? { threadId: { $in: await threads(db).distinct('_id', { memberIds: actor.id }) } }
      : {};
  const found = await messages(db)
    .find({ $text: { $search: query }, ...scope })
    .sort({ score: { $meta: 'textScore' } })
    .limit(SEARCH_SIZE)
    .toArray();

  return presentMessages(db, found, query);
}

export async function presentMessages(
  db: Db,
  found: MessageRecord[],
  query: string,
): Promise<SearchHit[]> {
  const titles = await listTitles(
    db,
    found.map(({ threadId }) => threadId),
  );
  return found.map(({ threadId, seq, senderId, body }) => ({
    threadId,
    title: titles.get(threadId) ?? '',
    seq,
    from: senderId,
    snippet: snippetAround(body, query),
  }));
}
