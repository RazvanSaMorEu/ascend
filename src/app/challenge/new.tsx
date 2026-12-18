import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { createChallenge } from '@/sync/social';
import { Button, Chip, Field, Screen, T } from '@/ui/kit';
import { useColors } from '@/ui/theme';

export default function NewChallenge() {
  const c = useColors();
  const [title, setTitle] = useState('Volume week');
  const [metric, setMetric] = useState<'volume' | 'sessions' | 'sets'>('volume');
  const [days, setDays] = useState(7);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <Screen>
      <Field label="Name" value={title} onChangeText={setTitle} autoCapitalize="sentences" />
      <T v="headline">Who wins?</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Chip label="Most volume lifted" selected={metric === 'volume'} onPress={() => setMetric('volume')} />
        <Chip label="Most sessions" selected={metric === 'sessions'} onPress={() => setMetric('sessions')} />
        <Chip label="Most hard sets" selected={metric === 'sets'} onPress={() => setMetric('sets')} />
      </View>
      <T v="headline">Length</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {[7, 14, 30].map((d) => <Chip key={d} label={`${d} days`} selected={days === d} onPress={() => setDays(d)} />)}
      </View>
      <T v="footnote" color={c.text2}>Starts today. Your friends see it in their Challenges tab and can join until it ends.</T>
      {err && <T color={c.red}>{err}</T>}
      <Button
        title={busy ? 'Creating…' : 'Create challenge'}
        disabled={busy || !title.trim()}
        onPress={async () => {
          setBusy(true);
          try {
            const ch = await createChallenge(title.trim(), metric, days);
            router.replace({ pathname: '/challenge/[id]', params: { id: ch.id } });
          } catch (e) {
            setErr(e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e));
          } finally {
            setBusy(false);
          }
        }}
      />
    </Screen>
  );
}
