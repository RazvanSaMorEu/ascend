import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { View } from 'react-native';

import { normalizeUrl } from '@/sync/client';
import { useAuthUser } from '@/sync/hooks';
import { signOut } from '@/sync/social';
import { syncNow } from '@/sync/sync';
import { useStore } from '@/store/store';
import { Button, Card, Field, Row, Screen, Section, T } from '@/ui/kit';
import { useSheet } from '@/ui/sheet';
import { tr, uiLocale } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

const STEPS = [
  'Go to supabase.com and create a free account and a new project (any name, pick a region near you).',
  'In the project: SQL Editor → New query. Paste the contents of supabase/schema.sql from the Ascend repo and press Run.',
  'Authentication → Sign In / Providers → Email: turn OFF “Confirm email” (simplest for a friends app).',
  'Project Settings → API: copy the Project URL and the anon public key, paste them below.',
  'Send your friends the same URL + key (or a build with them baked in) so you all share one project.',
];

export default function Cloud() {
  const c = useColors();
  const sheet = useSheet();
  const cloud = useStore((s) => s.cloud);
  const lastSyncAt = useStore((s) => s.lastSyncAt);
  const { user } = useAuthUser();
  const [url, setUrl] = useState(cloud?.url ?? '');
  const [key, setKey] = useState(cloud?.anonKey ?? '');
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setStatus(null);
    const u = normalizeUrl(url);
    try {
      const res = await fetch(`${u}/auth/v1/health`, { headers: { apikey: key.trim() } });
      if (!res.ok) throw new Error(tr('Server answered {s}. Check the URL and anon key.', { s: res.status }));
      useStore.getState().setCloud({ url: u, anonKey: key.trim() });
      setStatus('Connected ✓');
      if (!user) router.push('/auth');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Could not reach that project');
    } finally {
      setBusy(false);
    }
  };

  const sync = async () => {
    setBusy(true);
    const r = await syncNow();
    setBusy(false);
    setStatus(r.ok ? tr('Synced: {a} up, {b} down', { a: r.pushed, b: r.pulled }) : tr('Sync failed: {e}', { e: String(r.error) }));
  };

  return (
    <Screen>
      {user ? (
        <>
          <Section title="Account" footer={lastSyncAt ? tr('Last synced {d}', { d: new Date(lastSyncAt).toLocaleString(uiLocale()) }) : 'Not synced yet'}>
            <Row title={user.email ?? 'Signed in'} subtitle={cloud?.url.replace('https://', '')} />
            <Row title="Sync now" onPress={sync} chevron={false} />
            <Row
              title="Sign out"
              destructive
              chevron={false}
              onPress={() => sheet.confirm('Sign out?', 'Your workouts stay on this phone. Friends features pause until you sign in again.', 'Sign out', async () => { await signOut(); router.back(); })}
            />
          </Section>
          {status && <T v="footnote" color={c.text2}>{status}</T>}
        </>
      ) : (
        <>
          <T color={c.text2}>
            Cloud is optional. It backs up your workouts and lets you and your friends share a feed, leaderboards and challenges. It runs on your own free Supabase project, so nobody else holds your data.
          </T>
          <Card>
            {STEPS.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: space.md }}>
                <T v="headline" color={c.tint}>{i + 1}</T>
                <T v="subhead" style={{ flex: 1 }}>{s}</T>
              </View>
            ))}
            <Button title="Open supabase.com" kind="secondary" small onPress={() => WebBrowser.openBrowserAsync('https://supabase.com/dashboard/new')} />
          </Card>
          <Field label="Project URL" value={url} onChangeText={setUrl} placeholder="https://xxxx.supabase.co" />
          <Field label="anon public key" value={key} onChangeText={setKey} placeholder="eyJhbGciOi…" />
          <Button title={busy ? 'Checking…' : cloud ? 'Update & continue' : 'Connect'} onPress={save} disabled={busy || !url || key.length < 20} />
          {status && <T v="footnote" color={status.endsWith('✓') ? c.green : c.red}>{status}</T>}
          {cloud && <Button title="Sign in" kind="secondary" onPress={() => router.push('/auth')} />}
          {cloud && (
            <Button title="Disconnect cloud" kind="plain" onPress={() => { useStore.getState().setCloud(null); setStatus(null); }} />
          )}
        </>
      )}
      {sheet.element}
    </Screen>
  );
}
