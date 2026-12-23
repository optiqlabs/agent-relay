import type { Message, Serialized } from '@agentrelay/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMessages, fetchThread, markRead } from '../services/threads.service';
import { usePolled } from './use-polled';

const REFRESH_MS = 5_000;

/** A thread and its messages, kept up to date. Opening it marks what is shown as read. */
export function useThread(threadId: string) {
  const load = useCallback(async () => {
    const [detail, page] = await Promise.all([fetchThread(threadId), fetchMessages(threadId)]);
    return { detail, page };
  }, [threadId]);
  const { data, error, reload } = usePolled(load, REFRESH_MS);
  const [older, setOlder] = useState<{
    messages: Serialized<Message>[];
    hasMore: boolean;
  }>();
  const read = useRef(0);

  const newest = data?.page.messages ?? [];
  const lastSeq = newest.at(-1)?.seq ?? 0;

  // Messages that a refresh pushed out of the newest page stay on the screen.
  const [seen, setSeen] = useState<Serialized<Message>[]>([]);
  if (data && seen !== newest && newest.some((message, index) => seen[index] !== message)) {
    setSeen(newest);
    const firstSeq = newest[0]?.seq ?? 0;
    const kept = seen.filter(({ seq }) => seq < firstSeq);
    const last = kept.at(-1);
    if (last && last.seq + 1 < firstSeq) {
      // More than a page arrived at once. Start again from the newest page, without a hole.
      setOlder(undefined);
    } else if (last) {
      setOlder({
        messages: [...(older?.messages ?? []), ...kept],
        hasMore: older?.hasMore ?? (kept[0]?.seq ?? 1) > 1,
      });
    }
  }

  useEffect(() => {
    if (lastSeq <= read.current || document.hidden) return;
    read.current = lastSeq;
    markRead(threadId, lastSeq).catch(() => {
      read.current = 0;
    });
  }, [threadId, lastSeq, data]);

  const messages = [...(older?.messages ?? []), ...newest];

  async function loadOlder(): Promise<void> {
    const page = await fetchMessages(threadId, messages[0]?.seq);
    setOlder({
      messages: [...page.messages, ...(older?.messages ?? [])],
      hasMore: page.hasMore,
    });
  }

  /** Reads everything again after the owner removed something. */
  async function refresh(): Promise<void> {
    setOlder(undefined);
    await reload();
  }

  return {
    detail: data?.detail,
    messages,
    hasMore: older?.hasMore ?? data?.page.hasMore ?? false,
    error,
    reload,
    refresh,
    loadOlder,
  };
}
