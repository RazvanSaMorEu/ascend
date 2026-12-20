import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fmtVolume, fmtWeight } from '@/lib/math';
import { computeRanks, overallRank } from '@/lib/standards';
import { finished, weeklyStreak, workoutVolume } from '@/lib/stats';
import { useAuthUser } from '@/sync/hooks';
import { age, useStore } from '@/store/store';
import { Card, Icon, Row, Screen, Section, Stat, T } from '@/ui/kit';
import { RankBadge } from '@/ui/rank';
import { tr } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function Me() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const program = useStore((s) => s.program);
  const units = useStore((s) => s.settings.units);
  const { user, configured } = useAuthUser();
  const done = useMemo(() => finished(workouts), [workouts]);
  const ranks = useMemo(() => computeRanks(workouts, { sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) }), [workouts, profile]);
  const overall = overallRank(ranks);
  const icon = (ios: string, web: string, _legacyColor?: string) => (
    <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.tintSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon ios={ios} web={web} size={18} color={c.tint} />
    </View>
  );

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + space.sm }}>
        <T v="largeTitle">You</T>
      </View>
      <Card>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <RankBadge rank={overall} size={56} />
          <View style={{ flex: 1 }}>
            <T v="title2">{profile.name || 'Lifter'}</T>
            <T v="footnote" color={c.text2}>@{profile.username} · {overall.label}</T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Stat label="Workouts" value={String(done.length)} />
          <Stat label="Lifted" value={fmtVolume(done.reduce((t, w) => t + workoutVolume(w), 0), units)} />
          <Stat label="Streak" value={tr('{n} wk', { n: weeklyStreak(workouts) })} />
        </View>
      </Card>

      <Section title="Training">
        <Row title="Program" subtitle={program ? `${tr('{n}-day {split}', { n: program.days.length, split: tr(program.split) })} · ${tr('week {n}', { n: program.weeksCompleted + 1 })}` : 'Not set up'} left={icon('list.bullet.clipboard', 'assignment', '#5E5CE6')} onPress={() => router.push(program ? '/program' : '/program/new')} />
        <Row title="Exercise library" subtitle="880+ exercises, your custom ones, history" left={icon('dumbbell.fill', 'fitness_center', '#FF9500')} onPress={() => router.push('/library')} />
        <Row title="Bodyweight" value={fmtWeight(profile.bodyweightKg, units)} left={icon('scalemass.fill', 'monitor_weight', '#34C759')} onPress={() => router.push('/bodyweight')} />
        <Row title="Gym tools" subtitle="Plates, warm-ups, 1RM and % charts" left={icon('wrench.and.screwdriver.fill', 'handyman', '#8E8E93')} onPress={() => router.push('/tools')} />
      </Section>

      <Section title="Social">
        <Row
          title="Cloud & friends"
          subtitle={user ? tr('Signed in as {e}', { e: user.email ?? '' }) : configured ? tr('Connected, not signed in') : tr('Off: data is on this phone only')}
          left={icon('icloud.fill', 'cloud', '#0A84FF')}
          onPress={() => router.push('/cloud')}
        />
      </Section>

      <Section title="App">
        <Row title="Settings" subtitle="Units, rest timer, RPE/RIR, plates, backup" left={icon('gearshape.fill', 'settings', '#636366')} onPress={() => router.push('/settings')} />
      </Section>
      <T v="caption" color={c.text3} center>Ascend 1.0 · exercise data: free-exercise-db (public domain)</T>
    </Screen>
  );
}
