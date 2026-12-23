import type { SearchHit, SearchResults, SharedFile, ThreadHit } from '@agentrelay/shared';
import type { Db } from 'mongodb';
import { MAX_QUERY_LENGTH, SEARCH_SIZE, SEARCH_TIMEOUT_MS } from '../constants/limits.js';
import { briefs, messages, threads } from '../database/collections.js';
import { listSharedFiles } from '../files/files.service.js';
import type { OwnerSearchRequest } from '../interfaces/owner-search-request.interface.js';
import { searchWords, wordConditions } from '../utils/search.util.js';
import { snippetAround } from '../utils/snippet.util.js';
import { requireText } from '../utils/validation.util.js';
import { presentMessages } from './search.service.js';

/** Searches threads, messages and files at once, while the owner is typing. */
export async function searchAll(
  db: Db,
  { query, agentId }: OwnerSearchRequest,
): Promise<SearchResults> {
  requireText('query', query, MAX_QUERY_LENGTH);
  if (searchWords(query).length === 0) return { threads: [], messages: [], files: [] };

  const scope = agentId
    ? { threadId: { $in: await threads(db).distinct('_id', { memberIds: agentId }) } }
    : {};
  const [foundThreads, foundMessages, foundFiles] = await Promise.all([
    findThreads(db, query, agentId),
    findMessages(db, query, scope),
    findFiles(db, query, scope),
  ]);
  return { threads: foundThreads, messages: foundMessages, files: foundFiles };
}

async function findThreads(db: Db, query: string, agentId?: string): Promise<ThreadHit[]> {
  const byBrief = await briefs(db)
    .find({ $text: { $search: allWords(query) } })
    .project<{ threadId: string }>({ threadId: 1 })
    .limit(SEARCH_SIZE)
    .toArray();
  const found = await threads(db)
    .find({
      ...(agentId && { memberIds: agentId }),
      $or: [
        { $and: wordConditions('title', query) },
        { _id: { $in: byBrief.map(({ threadId }) => threadId) } },
      ],
    })
    .sort({ updatedAt: -1 })
    .limit(SEARCH_SIZE)
    .maxTimeMS(SEARCH_TIMEOUT_MS)
    .toArray();
  return Promise.all(
    found.map(async ({ _id, title, status, updatedAt }) => {
      const brief = await briefs(db).findOne({ threadId: _id }, { sort: { version: -1 } });
      const snippet = snippetAround(brief?.text ?? '', query);
      return { threadId: _id, title, status, snippet, updatedAt };
    }),
  );
}

/** The index finds whole words. Only when it finds none, the newest messages are read for a part. */
async function findMessages(db: Db, query: string, scope: object): Promise<SearchHit[]> {
  const whole = await messages(db)
    .find({ $text: { $search: allWords(query) }, ...scope })
    .sort({ createdAt: -1 })
    .limit(SEARCH_SIZE)
    .toArray();
  if (whole.length > 0) return presentMessages(db, whole, query);

  const partial = await messages(db)
    .find({ $and: wordConditions('body', query), ...scope })
    .sort({ createdAt: -1 })
    .limit(SEARCH_SIZE)
    .maxTimeMS(SEARCH_TIMEOUT_MS)
    .toArray();
  return presentMessages(db, partial, query);
}

async function findFiles(db: Db, query: string, scope: object): Promise<SharedFile[]> {
  const inFile = ['name', 'summary'].map((field) => ({ $and: wordConditions(field, query) }));
  return listSharedFiles(db, { $or: inFile, ...scope }, SEARCH_SIZE);
}

/** Quoted words must all be there. Unquoted, one of them would be enough. */
function allWords(query: string): string {
  return searchWords(query)
    .map((word) => `"${word}"`)
    .join(' ');
}
