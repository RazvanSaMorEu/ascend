import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import { useStore } from '@/store/store';
import { supa } from './client';
import { syncNow } from './sync';

/** Syncs on launch, on returning to the app, and shortly after a workout is finished or edited. */
export function useCloudSync() {
  const cloud = useStore((s) => s.cloud);
  const lastChange = useStore((s) => s.workouts.reduce((m, w) => (w.endedAt || w.deleted ? Math.max(m, w.updatedAt) : m), 0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!cloud || !supa()) return;
    syncNow();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') syncNow();
    });
    return () => sub.remove();
  }, [cloud]);

  useEffect(() => {
    if (!cloud || !lastChange) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => syncNow(), 1500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [cloud, lastChange]);
}
