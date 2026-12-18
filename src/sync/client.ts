import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

import { useStore } from '@/store/store';

let client: SupabaseClient | null = null;
let clientKey = '';

/** Supabase client for the configured project, or null while cloud isn't set up. */
export function supa(): SupabaseClient | null {
  const cfg = useStore.getState().cloud;
  if (!cfg?.url || !cfg.anonKey) return null;
  const key = cfg.url + cfg.anonKey;
  if (client && clientKey === key) return client;
  client = createClient(cfg.url, cfg.anonKey, {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: Platform.OS === 'web',
      storageKey: 'ascend-auth',
    },
  });
  clientKey = key;
  return client;
}

export async function currentUser() {
  const c = supa();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data.session?.user ?? null;
}

export function normalizeUrl(input: string) {
  let u = input.trim();
  if (/^[a-z0-9]{20}$/.test(u)) u = `https://${u}.supabase.co`;
  if (!/^https?:\/\//.test(u)) u = 'https://' + u;
  return u.replace(/\/+$/, '');
}
