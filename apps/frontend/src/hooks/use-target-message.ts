import type { Message, Serialized } from '@agentrelay/shared';
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * The number of the message that the address points at, such as #message-5.
 * It loads older messages until that one is there, and scrolls to it once.
 */
export function useTargetMessage(
  messages: Serialized<Message>[],
  hasMore: boolean,
  loadOlder: () => Promise<void>,
): number | undefined {
  const { hash, key } = useLocation();
  const target = Number(/^#message-(\d+)$/.exec(hash)?.[1]) || undefined;
  const shown = useRef<string>(undefined);
  const firstSeq = messages[0]?.seq;

  useEffect(() => {
    if (target === undefined || firstSeq === undefined || shown.current === key) return;
    if (firstSeq > target && hasMore) {
      loadOlder().catch(() => {
        // The button for older messages is still there.
        shown.current = key;
      });
      return;
    }
    shown.current = key;
    document.getElementById(`message-${target}`)?.scrollIntoView({ block: 'center' });
    // Only a new target or an older page matters, not each refresh.
  }, [target, key, firstSeq]);

  return target;
}
