import { useCallback, useEffect, useRef, useState } from 'react';
import type { Polled } from '../interfaces/polled.interface';
import { errorMessage } from '../utils/error.util';

/**
 * Loads data now, whenever `load` changes, and then at an interval while the page is visible.
 * Pass a `load` from useCallback. A late answer to an older `load` is dropped.
 */
export function usePolled<T>(load: () => Promise<T>, intervalMs?: number): Polled<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const current = useRef(load);

  const reload = useCallback(async () => {
    try {
      const next = await load();
      if (current.current !== load) return;
      setData(next);
      setError(undefined);
    } catch (failure) {
      if (current.current === load) setError(errorMessage(failure));
    }
  }, [load]);

  useEffect(() => {
    current.current = load;
    void reload();
    if (intervalMs === undefined) return undefined;

    const refresh = () => {
      if (!document.hidden) void reload();
    };
    const timer = setInterval(refresh, intervalMs);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load, reload, intervalMs]);

  return { data, error, reload };
}
