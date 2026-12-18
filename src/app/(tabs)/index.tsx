import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exerciseName } from '@/lib/exercises';
import { fmtClock, fmtVolume, fmtWeight, startOfWeek } from '@/lib/math';
import { computeRanks, overallRank } from '@/lib/standards';
import { finished, prsInWorkout, setsPerMuscle, weeklyStreak, workoutVolume } from '@/lib/stats';
import { MUSCLE_LABEL, MUSCLES } from '@/lib/types';
import { age, useActiveWorkout, useStore } from '@/store/store';
import { Button, Card, Icon, ProgressBar, Screen, Stat, T } from '@/ui/kit';
import { RankBadge } from '@/ui/rank';
import { useNow } from '@/ui/rest';
import { space, useColors } from '@/ui/theme';

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function Today() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const workouts = useStore((s) => s.workouts);
  const program = useStore((s) => s.program);
  const units = useStore((s) => s.settings.units);
  const active = useActiveWorkout();
  const now = useNow(!!active, 1000);

  const done = useMemo(() => finished(workouts), [workouts]);
  const week = startOfWeek(Date.now());
  const thisWeek = done.filter((w) => w.startedAt >= week);
  const streak = useMemo(() => weeklyStreak(workouts), [workouts]);
  const ranks = useMemo(() => computeRanks(workouts, { sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) }), [workouts, profile]);
  const overall = overallRank(ranks);
  const muscleSets = useMemo(() => setsPerMuscle(workouts, week), [workouts, week]);
  const recentPrs = useMemo(() => {
    const out: { name: string; text: string; date: number }[] = [];
    for (const w of done.slice(0, 8)) {
      if (Date.now() - w.startedAt > 21 * 864e5) break;
      for (const p of prsInWorkout(workouts, w)) {
        out.push({
          name: exerciseName(p.exerciseId),
          text: p.kind === 'e1rm' ? `est. 1RM ${fmtWeight(p.value, units)}` : p.kind === 'weight' ? `heaviest ${fmtWeight(p.value, units)}` : p.kind === 'reps' ? `${p.value} reps` : `volume ${fmtVolume(p.value, units)}`,
          date: w.startedAt,
        });
      }
    }
    return out.slice(0, 5);
  }, [done, workouts, units]);

  const nextDay = program?.days[program.nextDayIndex];
  const daysTrained = new Set(thisWeek.map((w) => (new Date(w.startedAt).getDay() + 6) % 7));
  const target = program?.inputs.daysPerWeek ?? 3;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const start = (opts?: Parameters<ReturnType<typeof useStore.getState>['startWorkout']>[0]) => {
    useStore.getState().startWorkout(opts);
    router.push('/workout');
  };

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T v="footnote" color={c.text2}>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}</T>
          <T v="largeTitle" numberOfLines={1}>{greet}{profile.name ? `, ${profile.name.split(' ')[0]}` : ''}</T>
        </View>
        <Pressable onPress={() => router.push('/ranks')} accessibilityRole="button" accessibilityLabel={`Overall rank ${overall.label}`}>
          <RankBadge rank={overall} size={48} />
        </Pressable>
      </View>

      {active && (
        <Card onPress={() => router.push('/workout')} style={{ backgroundColor: c.tint, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="headline" color={c.onTint}>{active.name}</T>
            <T v="footnote" color={c.onTint} tabular>In progress · {fmtClock((now - active.startedAt) / 1000)}</T>
          </View>
          <T v="headline" color={c.onTint}>Resume ›</T>
        </Card>
      )}

      {!active && nextDay && program && (
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <T v="caption" color={c.text2}>{program.deloadWeek ? 'DELOAD WEEK · ' : ''}UP NEXT · WEEK {program.weeksCompleted + 1}</T>
              <T v="title2">{nextDay.name}</T>
              <T v="footnote" color={c.text2}>{nextDay.focus} · {nextDay.slots.length} exercises</T>
            </View>
            <Pressable onPress={() => router.push('/program')} accessibilityRole="button" hitSlop={8}>
              <T color={c.tint}>Program</T>
            </Pressable>
          </View>
          <View style={{ gap: 4 }}>
            {nextDay.slots.slice(0, 5).map((s) => (
              <View key={s.id} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="subhead" numberOfLines={1} style={{ flex: 1 }}>{exerciseName(s.exerciseId)}</T>
                <T v="subhead" color={c.text2} tabular>{s.sets} × {s.repMin}–{s.repMax}</T>
              </View>
            ))}
            {nextDay.slots.length > 5 && <T v="footnote" color={c.text3}>+{nextDay.slots.length - 5} more</T>}
          </View>
          <Button title={`Start ${nextDay.name}`} icon={{ ios: 'play.fill', web: 'play_arrow' }} onPress={() => start({ day: nextDay })} />
        </Card>
      )}

      {!active && !program && (
        <Card onPress={() => router.push('/program/new')}>
          <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
            <Icon ios="wand.and.stars" web="auto_awesome" size={28} color={c.tint} />
            <View style={{ flex: 1 }}>
              <T v="headline">Build your program</T>
              <T v="footnote" color={c.text2}>2 minutes. Fits your week, gear, injuries and weak spots.</T>
            </View>
          </View>
        </Card>
      )}

      {!active && (
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="Empty workout" kind="secondary" style={{ flex: 1 }} onPress={() => start()} />
          {done[0] && <Button title="Repeat last" kind="secondary" style={{ flex: 1 }} onPress={() => start({ copyOf: done[0].id, name: done[0].name })} />}
        </View>
      )}

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T v="headline">This week</T>
          <T v="footnote" color={c.text2}>{streak > 0 ? `🔥 ${streak}-week streak` : 'Start a streak'}</T>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {DAYS.map((d, i) => {
            const on = daysTrained.has(i);
            const today = (new Date().getDay() + 6) % 7 === i;
            return (
              <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                <T v="caption" color={today ? c.tint : c.text2} weight={today ? '700' : '400'}>{d}</T>
                <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.greenFill : c.fill }}>
                  {on && <Icon ios="checkmark" web="check" size={14} color="#fff" weight="bold" />}
                </View>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Stat label="Sessions" value={`${thisWeek.length}/${target}`} />
          <Stat label="Volume" value={fmtVolume(thisWeek.reduce((t, w) => t + workoutVolume(w), 0), units)} />
          <Stat label="Workouts" value={String(done.length)} sub="all time" />
        </View>
      </Card>

      {recentPrs.length > 0 && (
        <Card>
          <T v="headline">Recent PRs 🏆</T>
          {recentPrs.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <T v="subhead" numberOfLines={1} style={{ flex: 1 }}>{p.name}</T>
              <T v="subhead" color={c.green} weight="600">{p.text}</T>
            </View>
          ))}
        </Card>
      )}

      {thisWeek.length > 0 && (
        <Card>
          <T v="headline">Hard sets per muscle this week</T>
          <T v="footnote" color={c.text2}>10–20 a week is the growth sweet spot for most people.</T>
          {MUSCLES.filter((m) => m !== 'forearms').map((m) => {
            const n = muscleSets[m];
            return (
              <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <T v="footnote" style={{ width: 84 }}>{MUSCLE_LABEL[m]}</T>
                <View style={{ flex: 1 }}>
                  <ProgressBar value={n / 20} color={n >= 10 ? c.greenFill : n > 0 ? c.tint : c.fill} />
                </View>
                <T v="footnote" color={c.text2} tabular style={{ width: 30, textAlign: 'right' }}>{Math.round(n)}</T>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
