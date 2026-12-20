import { useCallback } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { fmtDuration, fmtVolume } from '@/lib/math';
import { rankFromScore, TIER_COLOR } from '@/lib/standards';
import { MUSCLE_LABEL, MUSCLES, type Muscle } from '@/lib/types';
import { useLoad } from '@/sync/hooks';
import { getProfile, removeFriend, userSummaries } from '@/sync/social';
import { useStore } from '@/store/store';
import { Button, Card, Row, Screen, Section, Stat, T } from '@/ui/kit';
import { BodyMap, RankBadge } from '@/ui/rank';
import { useSheet } from '@/ui/sheet';
import { plural, tr, uiLocale } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function UserProfile() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const units = useStore((s) => s.settings.units);
  const sheet = useSheet();
  const { data, error } = useLoad(useCallback(async () => ({ p: await getProfile(id), s: await userSummaries(id).catch(() => []) }), [id]));
  const p = data?.p;
  if (error) return <Screen><T color={c.red}>{error}</T></Screen>;
  if (!p) return <Screen><T color={c.text2}>{data ? 'Profile not found.' : 'Loading…'}</T></Screen>;
  const overall = rankFromScore(p.overall_score);
  const fills = Object.fromEntries(MUSCLES.map((m) => [m, (p.muscle_scores?.[m] ?? 0) > 0 ? TIER_COLOR[rankFromScore(p.muscle_scores[m]).tier] : undefined])) as Partial<Record<Muscle, string>>;
  return (
    <>
      <Stack.Screen options={{ title: '@' + p.username }} />
      <Screen>
        <Card style={{ alignItems: 'center' }}>
          <RankBadge rank={overall} size={80} />
          <T v="title2">{p.display_name || p.username}</T>
          <T v="subhead" color={c.text2}>{overall.label}</T>
          <View style={{ flexDirection: 'row', gap: space.md, alignSelf: 'stretch' }}>
            <Stat label="Workouts" value={String(p.total_workouts)} />
            <Stat label="This week" value={fmtVolume(p.weekly_volume_kg, units)} />
            <Stat label="Streak" value={`${p.streak_weeks} wk`} />
          </View>
        </Card>
        <Card>
          <BodyMap fills={fills} width={300} />
        </Card>
        <Section title="Muscle ranks">
          {[...MUSCLES].sort((a, b) => (p.muscle_scores?.[b] ?? 0) - (p.muscle_scores?.[a] ?? 0)).map((m) => {
            const r = rankFromScore(p.muscle_scores?.[m] ?? 0);
            return <Row key={m} title={MUSCLE_LABEL[m]} left={<RankBadge rank={r} size={28} />} value={(p.muscle_scores?.[m] ?? 0) > 0 ? r.label : 'Unranked'} />;
          })}
        </Section>
        {(data?.s.length ?? 0) > 0 && (
          <Section title="Recent workouts">
            {data!.s.map((s) => (
              <Row key={s.id} title={s.title} subtitle={`${new Date(s.started_at).toLocaleDateString(uiLocale())} · ${fmtDuration(s.duration_sec)} · ${tr('{n} sets', { n: s.sets })}${s.prs.length ? ` · ${plural(s.prs.length, ['PR', 'PRs'], ['record', 'recorduri', 'de recorduri'])}` : ''}`} value={fmtVolume(s.volume_kg, units)} />
            ))}
          </Section>
        )}
        <Button title="Remove friend" kind="plain" onPress={() => sheet.confirm('Remove friend?', tr('You and @{u} will stop seeing each other’s workouts.', { u: p.username }), 'Remove', async () => { await removeFriend(id); })} />
      </Screen>
      {sheet.element}
    </>
  );
}
