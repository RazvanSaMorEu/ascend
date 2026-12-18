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
import { Button, Card, Icon, ProgressBar, Screen, T } from '@/ui/kit';
import { Ring } from '@/ui/ring';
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

  const volume = thisWeek.reduce((t, w) => t + workoutVolume(w), 0);
  const firstName = profile.name ? profile.name.split(' ')[0] : '';

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: space.xs }}>
          <T v="caption" color={c.text3} weight="700" style={{ letterSpacing: 1 }}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}
          </T>
          <T v="largeTitle" numberOfLines={2}>{greet}{firstName ? `,\n${firstName}` : ''}</T>
        </View>
        <Pressable onPress={() => router.push('/ranks')} accessibilityRole="button" accessibilityLabel={`Overall rank ${overall.label}`} style={{ alignItems: 'center', gap: space.xs }}>
          <RankBadge rank={overall} size={56} />
          <T v="caption" color={c.text2} weight="700">{overall.label}</T>
        </Pressable>
      </View>

      {active && (
        <Card onPress={() => router.push('/workout')} style={{ backgroundColor: c.tint, borderColor: c.tint, flexDirection: 'row', alignItems: 'center', shadowColor: c.tint, shadowOpacity: 0.35, shadowRadius: 20, shadowOffset: { width: 0, height: 6 } }}>
          <View style={{ flex: 1, gap: space.xs }}>
            <T v="caption" color={c.onTint} weight="700" style={{ letterSpacing: 1, opacity: 0.7 }}>IN PROGRESS</T>
            <T v="title2" color={c.onTint}>{active.name}</T>
          </View>
          <T v="title2" color={c.onTint} tabular>{fmtClock((now - active.startedAt) / 1000)}</T>
          <Icon ios="chevron.right" web="chevron_right" size={18} color={c.onTint} weight="bold" />
        </Card>
      )}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
        <Ring value={thisWeek.length / target} size={112} stroke={12}>
          <T v="largeTitle" tabular>{thisWeek.length}</T>
          <T v="caption" color={c.text3} weight="700">OF {target}</T>
        </Ring>
        <View style={{ flex: 1, gap: space.md }}>
          <View style={{ gap: space.xs }}>
            <T v="headline">{thisWeek.length >= target ? 'Week complete' : thisWeek.length === 0 ? 'Fresh week' : `${target - thisWeek.length} to go this week`}</T>
            <T v="footnote" color={streak > 0 ? c.orange : c.text3} weight="700">{streak > 0 ? `🔥 ${streak}-week streak` : 'Train this week to start a streak'}</T>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {DAYS.map((d, i) => {
              const on = daysTrained.has(i);
              const today = (new Date().getDay() + 6) % 7 === i;
              return (
                <View key={i} style={{ alignItems: 'center', gap: space.xs }}>
                  <View style={{ width: 12, height: 28, borderRadius: 6, backgroundColor: on ? c.tint : c.fill, borderWidth: today && !on ? 1.5 : 0, borderColor: c.text2 }} />
                  <T v="caption" color={today ? c.text : c.text3} weight="700">{d}</T>
                </View>
              );
            })}
          </View>
        </View>
      </Card>

      {!active && nextDay && program && (
        <Card style={{ gap: space.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: space.xs }}>
              <T v="caption" color={c.tint} weight="700" style={{ letterSpacing: 1 }}>{program.deloadWeek ? 'DELOAD WEEK · ' : ''}UP NEXT · WEEK {program.weeksCompleted + 1}</T>
              <T v="largeTitle">{nextDay.name}</T>
              <T v="footnote" color={c.text2}>{nextDay.focus} · {nextDay.slots.length} exercises · ~{program.inputs.minutes} min</T>
            </View>
            <Pressable onPress={() => router.push('/program')} accessibilityRole="button" accessibilityLabel="Open program" hitSlop={8} style={{ padding: space.sm, borderRadius: 999, backgroundColor: c.card2 }}>
              <Icon ios="list.bullet" web="list" size={18} color={c.text} />
            </Pressable>
          </View>
          <View style={{ gap: space.sm }}>
            {nextDay.slots.slice(0, 5).map((s, i) => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: i === 0 ? c.tintSoft : c.card2, alignItems: 'center', justifyContent: 'center' }}>
                  <T v="caption" weight="700" color={i === 0 ? c.tint : c.text2}>{i + 1}</T>
                </View>
                <T v="subhead" numberOfLines={1} style={{ flex: 1 }}>{exerciseName(s.exerciseId)}</T>
                <T v="footnote" color={c.text3} weight="700" tabular>{s.sets}×{s.repMin}–{s.repMax}</T>
              </View>
            ))}
            {nextDay.slots.length > 5 && <T v="footnote" color={c.text3} style={{ marginLeft: 40 }}>+{nextDay.slots.length - 5} more</T>}
          </View>
          <Button title={`Start ${nextDay.name}`} icon={{ ios: 'play.fill', web: 'play_arrow' }} onPress={() => start({ day: nextDay })} />
        </Card>
      )}

      {!active && !program && (
        <Card onPress={() => router.push('/program/new')} style={{ flexDirection: 'row', gap: space.lg, alignItems: 'center' }}>
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.tintSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon ios="wand.and.stars" web="auto_awesome" size={24} color={c.tint} />
          </View>
          <View style={{ flex: 1, gap: space.xs }}>
            <T v="headline">Build your program</T>
            <T v="footnote" color={c.text2}>2 minutes. Fits your week, gear, injuries and weak spots.</T>
          </View>
        </Card>
      )}

      {!active && (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button title="Blank" kind="secondary" icon={{ ios: 'plus', web: 'add' }} style={{ flex: 1 }} onPress={() => start()} />
          {done[0] && <Button title="Repeat" kind="secondary" icon={{ ios: 'arrow.counterclockwise', web: 'replay' }} style={{ flex: 1 }} onPress={() => start({ copyOf: done[0].id, name: done[0].name })} />}
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: space.md }}>
        {[
          { label: 'Volume', value: fmtVolume(volume, units), sub: 'this week' },
          { label: 'Workouts', value: String(done.length), sub: 'all time' },
        ].map((x) => (
          <Card key={x.label} style={{ flex: 1, gap: space.xs }}>
            <T v="title2" tabular numberOfLines={1} adjustsFontSizeToFit>{x.value}</T>
            <T v="caption" color={c.text3} weight="700" style={{ letterSpacing: 1 }}>{x.label.toUpperCase()} · {x.sub.toUpperCase()}</T>
          </Card>
        ))}
      </View>

      {recentPrs.length > 0 && (
        <Card>
          <T v="headline">Recent PRs</T>
          {recentPrs.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.orangeSoft, alignItems: 'center', justifyContent: 'center' }}>
                <T v="footnote">🏆</T>
              </View>
              <T v="subhead" numberOfLines={1} style={{ flex: 1 }}>{p.name}</T>
              <T v="footnote" color={c.tint} weight="700">{p.text}</T>
            </View>
          ))}
        </Card>
      )}

      {thisWeek.length > 0 && (
        <Card>
          <View style={{ gap: space.xs }}>
            <T v="headline">Hard sets per muscle</T>
            <T v="footnote" color={c.text3}>10–20 a week is the growth sweet spot.</T>
          </View>
          {MUSCLES.filter((m) => m !== 'forearms').map((m) => {
            const n = muscleSets[m];
            return (
              <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <T v="footnote" color={c.text2} style={{ width: 84 }}>{MUSCLE_LABEL[m]}</T>
                <View style={{ flex: 1 }}>
                  <ProgressBar value={n / 20} height={8} color={n >= 10 ? c.tint : n > 0 ? c.text2 : c.fill} />
                </View>
                <T v="footnote" weight="700" tabular style={{ width: 28, textAlign: 'right' }}>{Math.round(n)}</T>
              </View>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}
