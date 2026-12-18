import { router } from 'expo-router';
import { useState } from 'react';

import { claimProfile, signIn, signUp, usernameTaken } from '@/sync/social';
import { syncNow } from '@/sync/sync';
import { useStore } from '@/store/store';
import { Button, Field, Screen, Segmented, T } from '@/ui/kit';
import { useColors } from '@/ui/theme';

export default function Auth() {
  const c = useColors();
  const profile = useStore((s) => s.profile);
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState(profile.username);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const go = async () => {
    setBusy(true);
    setErr(null);
    try {
      if (mode === 'signup') {
        const res = await signUp(email.trim(), password);
        if (!res.session) {
          setErr('Account created, but email confirmation is on in Supabase. Confirm the email, then sign in (or turn off “Confirm email” in the project).');
          setMode('signin');
          return;
        }
        if (await usernameTaken(username, res.user?.id)) throw new Error('That username is taken. Pick another.');
        await claimProfile(username, profile.name);
        useStore.getState().setProfile({ username });
      } else {
        const res = await signIn(email.trim(), password);
        if (!(await usernameTaken(username, res.user.id))) await claimProfile(username, profile.name).catch(() => {});
      }
      useStore.getState().markSynced(0); // push everything on first sync for this account
      await syncNow();
      router.back();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Segmented options={[{ label: 'Create account', value: 'signup' }, { label: 'Sign in', value: 'signin' }]} value={mode} onChange={setMode} />
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
      <Field label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />
      <Field
        label="Username friends will see"
        value={username}
        onChangeText={(s) => setUsername(s.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20))}
      />
      {err && <T v="footnote" color={c.red}>{err}</T>}
      <Button
        title={busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        onPress={go}
        disabled={busy || !/.+@.+\..+/.test(email) || password.length < 8 || !/^[a-z0-9_]{3,20}$/.test(username)}
      />
      <T v="footnote" color={c.text2}>
        Your account lives in your own Supabase project. Workouts are private; friends only see summaries, PRs and ranks.
      </T>
    </Screen>
  );
}
