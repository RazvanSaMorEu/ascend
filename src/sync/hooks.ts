import type { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useStore } from '@/store/store';
import { supa } from './client';

export function useAuthUser() {
  const cloud = useStore((s) => s.cloud);
  const [session, setSession] = useState<{cloud: typeof cloud; user: User | null} | null>(null);
  useEffect(() => {
    const c = supa();
    if (!c) return;
    const { data } = c.auth.onAuthStateChange((_event, current) => {
      setSession({cloud, user:current?.user ?? null});
    });
    return () => data.subscription.unsubscribe();
  }, [cloud]);
  return { user: cloud && session?.cloud === cloud ? session.user : null, ready: !cloud || session?.cloud === cloud, configured: !!cloud };
}

export function useLoad<T>(run: () => Promise<T>) {
  const request = useRef(0);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const result = await run();
      if (id === request.current) setData(result);
    } catch (e) {
      if (id === request.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [run]);
  const invalidate = useCallback(() => { request.current += 1; }, []);
  useEffect(() => {
    const previous = request.current;
    queueMicrotask(() => { if (previous === request.current) void reload(); });
    return invalidate;
  }, [reload, invalidate]);
  return { data, error, loading, reload };
}
