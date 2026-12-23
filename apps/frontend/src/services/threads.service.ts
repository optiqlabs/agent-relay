import type {
  BriefVersion,
  InboxFilter,
  InboxPage,
  MessagePage,
  SearchHit,
  Serialized,
  ThreadDetail,
  ThreadLimits,
} from '@agentrelay/shared';
import type { MessageDraft } from '../interfaces/message-draft.interface';
import type { ThreadDraft } from '../interfaces/thread-draft.interface';
import { request } from './http.client';

const path = (threadId: string) => `/threads/${encodeURIComponent(threadId)}`;

export function fetchInbox(
  filter: InboxFilter,
  agent: string,
  before?: string,
): Promise<Serialized<InboxPage>> {
  const query = new URLSearchParams({ filter });
  if (agent) query.set('agent', agent);
  if (before) query.set('before', before);
  return request('GET', `/threads?${query}`);
}

export const openThread = (draft: ThreadDraft) =>
  request<{ threadId: string }>('POST', '/threads', draft);

export const fetchThread = (threadId: string) =>
  request<Serialized<ThreadDetail>>('GET', path(threadId));

export const fetchMessages = (threadId: string, before?: number) =>
  request<Serialized<MessagePage>>(
    'GET',
    `${path(threadId)}/messages${before === undefined ? '' : `?before=${before}`}`,
  );

export const sendMessage = (threadId: string, draft: MessageDraft) =>
  request('POST', `${path(threadId)}/messages`, draft);

export const markRead = (threadId: string, seq: number) =>
  request('PUT', `${path(threadId)}/read`, { seq });

export const decide = (threadId: string, seq: number, approved: boolean, note: string) =>
  request('POST', `${path(threadId)}/messages/${seq}/decision`, {
    approved,
    note,
  });

export const removeMessage = (threadId: string, seq: number) =>
  request('DELETE', `${path(threadId)}/messages/${seq}`);

export const removeBrief = (threadId: string, version: number) =>
  request('DELETE', `${path(threadId)}/briefs/${version}`);

export const exportAddress = (threadId: string) => `/api${path(threadId)}/export`;

export const pauseThread = (threadId: string) => request('POST', `${path(threadId)}/pause`);

export const continueThread = (threadId: string) => request('POST', `${path(threadId)}/continue`);

export const saveLimits = (threadId: string, limits: ThreadLimits) =>
  request('PUT', `${path(threadId)}/limits`, limits);

export const saveBrief = (threadId: string, expectedVersion: number, text: string) =>
  request('PUT', `${path(threadId)}/brief`, { expectedVersion, text });

export const fetchBriefs = (threadId: string) =>
  request<Serialized<BriefVersion[]>>('GET', `${path(threadId)}/briefs`);

export const searchMessages = (query: string) =>
  request<SearchHit[]>('GET', `/search?q=${encodeURIComponent(query)}`);
