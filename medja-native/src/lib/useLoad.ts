import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";

/**
 * Screen data loading: runs `fn` whenever the screen gains focus, and exposes
 * the states every screen needs (first load, error, pull-to-refresh).
 * `fn` should throw on failure; wrap Supabase responses in `must()`.
 * Pass `ready = false` while something `fn` depends on (e.g. the signed-in
 * member's role) is still loading; it runs as soon as `ready` turns true.
 */
export function useLoad<T>(fn: () => Promise<T>, ready = true) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const readyRef = useRef(ready);
  readyRef.current = ready;

  const run = useCallback(async () => {
    if (!readyRef.current) return;
    try {
      const result = await fnRef.current();
      setData(result);
      setError(null);
    } catch (e) {
      setError((e as Error).message || "Something went wrong.");
    }
  }, []);

  useFocusEffect(useCallback(() => { run(); }, [run]));

  // Focus already ran (and skipped) while not ready: load once it becomes ready.
  const wasReady = useRef(ready);
  useEffect(() => {
    if (ready && !wasReady.current) run();
    wasReady.current = ready;
  }, [ready, run]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await run();
    setRefreshing(false);
  }, [run]);

  return { data, error, loading: data === null && error === null, refreshing, refresh, reload: run };
}

/** Unwrap a Supabase response, throwing a readable error instead of returning null. */
export function must<T>(res: { data: T | null; error: { message: string } | null }, what = "data"): T {
  if (res.error) throw new Error(`Couldn't load ${what}. ${friendly(res.error.message)}`);
  return res.data as T;
}

/** Turn low-level errors into something an owner can act on. */
export function friendly(message: string): string {
  if (/network|fetch failed|hostname|timed out/i.test(message)) return "Check your connection and try again.";
  if (/JWT|expired|401/i.test(message)) return "Your session has expired. Sign in again.";
  return message;
}
