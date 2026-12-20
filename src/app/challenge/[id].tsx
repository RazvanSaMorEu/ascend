import { useCallback } from 'react';
import { Medal } from '@/ui/art';
import { Stack, useLocalSearchParams } from 'expo-router';

import { fmtVolume } from '@/lib/math';
import { useAuthUser, useLoad } from '@/sync/hooks';
import { challenges, getChallenge, joinChallenge, leaveChallenge, standings } from '@/sync/social';
import { useStore } from '@/store/store';
import { Button, Card, ProgressBar, Row, Screen, Section, T } from '@/ui/kit';
import { useNow } from '@/ui/rest';
import { plural, tr, uiLocale } from '@/lib/i18n';
import { useColors } from '@/ui/theme';

export default function ChallengeScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const units = useStore((s) => s.settings.units);
  const { user } = useAuthUser();
  const now = useNow(true, 60000);
  const { data, error, reload } = useLoad(useCallback(async () => {
    const ch = await getChallenge(id);
    const mine = (await challenges()).find((x) => x.id === id);
    const st = mine?.joined ? await standings(id) : [];
    return { ch, joined: !!mine?.joined, st };
  }, [id]));
  if (error) return <Screen><T color={c.red}>{error}</T></Screen>;
  const ch = data?.ch;
  if (!ch) return <Screen><T color={c.text2}>{data ? 'Challenge not found.' : 'Loading…'}</T></Screen>;
  const start = new Date(ch.starts_at).getTime();
  const end = new Date(ch.ends_at).getTime();

  const over = now > end;
  const fmt = (v: number) => (ch.metric === 'volume' ? fmtVolume(v, units) : `${Math.round(v)} ${ch.metric}`);
  const max = Math.max(1, ...(data?.st ?? []).map((s) => s.score));

  return (
    <>
      <Stack.Screen options={{ title: ch.title }} />
      <Screen>
        <Card>
          <T v="title2">{ch.title}</T>
          <T v="subhead" color={c.text2}>
            {{ volume: 'Most volume lifted', sessions: 'Most sessions', sets: 'Most hard sets' }[ch.metric]} ·{' '}
            {new Date(start).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' })} – {new Date(end).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' })}
          </T>
          <ProgressBar value={(now - start) / (end - start)} />
          <T v="footnote" color={c.text2}>{over ? 'Finished' : plural(Math.ceil((end - now) / 864e5), ['day left', 'days left'], ['zi rămasă', 'zile rămase', 'de zile rămase'])}</T>
          {!data.joined && !over && <Button title="Join challenge" onPress={async () => { await joinChallenge(id); reload(); }} />}
        </Card>
        {data.joined && (
          <Section title={over ? 'Final standings' : 'Standings'} footer="Counts finished workouts synced to the cloud.">
            {data.st.map((s, i) => (
              <Row
                key={s.user_id}
                title={`${i < 3 && s.score > 0 ? '' : `${i + 1}. `}${s.user_id === user?.id ? tr('You (me)') : s.display_name || s.username}`}
                left={i < 3 && s.score > 0 ? <Medal place={(i + 1) as 1 | 2 | 3} size={30} /> : undefined}
                subtitle={`@${s.username}`}
                value={fmt(s.score)}
                right={undefined}
              />
            ))}
          </Section>
        )}
        {data.joined && data.st.length > 0 && (
          <Card>
            {data.st.map((s) => (
              <ProgressBar key={s.user_id} value={s.score / max} color={s.user_id === user?.id ? c.tint : c.text3} height={10} />
            ))}
          </Card>
        )}
        {data.joined && !over && <Button title="Leave challenge" kind="plain" onPress={async () => { await leaveChallenge(id); reload(); }} />}
      </Screen>
    </>
  );
}
