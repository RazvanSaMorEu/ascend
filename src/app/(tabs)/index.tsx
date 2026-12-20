import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Photo } from '@/ui/guide';
import { exerciseName } from '@/lib/exercises';
import { fmtClock, fmtVolume, fmtWeight, startOfWeek } from '@/lib/math';
import { computeRanks, overallRank } from '@/lib/standards';
import { dayStreak, exerciseHistory, finished, prsInWorkout, recentDays, setsPerMuscle, workoutVolume } from '@/lib/stats';
import { suggest } from '@/lib/progression';
import { MUSCLE_LABEL, MUSCLES } from '@/lib/types';
import { age, useActiveWorkout, useStore } from '@/store/store';
import { Button, Card, Icon, Pill, ProgressBar, Screen, T } from '@/ui/kit';
import { StreakHero } from '@/ui/streak';
import { RankBadge } from '@/ui/rank';
import { useNow } from '@/ui/rest';
import { Trophy } from '@/ui/art';
import { getLang, tr } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function Today() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const profile = useStore((s) => s.profile);
  const preferences = useStore((s) => s.prefs);
  const workouts = useStore((s) => s.workouts);
  const program = useStore((s) => s.program);
  const units = useStore((s) => s.settings.units);
  const active = useActiveWorkout();
  const now = useNow(true, active ? 1000 : 60000);

  const done = useMemo(() => finished(workouts), [workouts]);
  const week = startOfWeek(now);
  const today = new Date(now).setHours(0,0,0,0);
  const thisWeek = done.filter((w) => w.startedAt >= week);
  const dStreak = useMemo(() => dayStreak(workouts, today), [workouts, today]);
  const last7 = useMemo(() => recentDays(workouts, 7, today), [workouts, today]);
  const ranks = useMemo(() => computeRanks(workouts, { sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) }), [workouts, profile]);
  const overall = overallRank(ranks);
  const muscleSets = useMemo(() => setsPerMuscle(workouts, week), [workouts, week]);
  const recentPrs = useMemo(() => {
    const out: { name: string; text: string; date: number }[] = [];
    for (const w of done.slice(0, 8)) {
      if (today - w.startedAt > 21 * 864e5) break;
      for (const p of prsInWorkout(workouts, w)) {
        out.push({
          name: exerciseName(p.exerciseId),
          text: p.kind === 'e1rm' ? tr('est. 1RM {w}', { w: fmtWeight(p.value, units) }) : p.kind === 'weight' ? tr('heaviest {w}', { w: fmtWeight(p.value, units) }) : p.kind === 'reps' ? tr('{n} reps', { n: p.value }) : tr('volume {w}', { w: fmtVolume(p.value, units) }),
          date: w.startedAt,
        });
      }
    }
    return out.slice(0, 5);
  }, [done, workouts, units, today]);

  const nextDay = program?.days[program.nextDayIndex];
  const plan = useMemo(() => {
    if (!nextDay) return [];
    return nextDay.slots.slice(0, 5).map((s) => {
      const hist = exerciseHistory(workouts, s.exerciseId);
      const sug = suggest(s.exerciseId, hist, { units, incrementKg: preferences[s.exerciseId]?.incrementKg, sets: s.sets, repMin: s.repMin, repMax: s.repMax, goal: program?.inputs.goal, deload: !!program?.deloadWeek });
      return { s, sug, last: hist[0]?.topKg };
    });
  }, [nextDay, workouts, units, program, preferences]);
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
            {new Date().toLocaleDateString(getLang() === 'ro' ? 'ro-RO' : undefined, { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase()}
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

      <StreakHero streak={dStreak} days={last7} weekDone={thisWeek.length} weekTarget={target} />

      {!active && nextDay && program && (
        <Card style={{ gap: space.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, gap: space.xs }}>
              <T v="caption" color={c.tint} weight="700" style={{ letterSpacing: 1 }}>{program.deloadWeek ? tr('DELOAD') + ' · ' : ''}{tr('TODAY · WEEK {n}', { n: program.weeksCompleted + 1 })}</T>
              <T v="largeTitle">{tr(nextDay.name)}</T>
              <T v="footnote" color={c.text2}>{tr(nextDay.focus)} · {tr('{n} exercises', { n: nextDay.slots.length })} · ~{program.inputs.minutes} min</T>
            </View>
            <Pressable onPress={() => router.push('/program')} accessibilityRole="button" accessibilityLabel="Open program" hitSlop={8} style={{ padding: space.sm, borderRadius: 999, backgroundColor: c.card2 }}>
              <Icon ios="list.bullet" web="list" size={18} color={c.text} />
            </Pressable>
          </View>
          <View style={{ gap: space.sm }}>
            {plan.map(({ s, sug, last }, i) => (
              <View key={s.id} style={{ gap: 6, paddingVertical: space.sm, borderTopWidth: i ? 1 : 0, borderTopColor: c.separator }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <Pressable onPress={() => router.push({pathname:'/exercise/[id]', params:{id:s.exerciseId}})}><Photo id={s.exerciseId}/></Pressable>
                  <T v="subhead" weight="700" numberOfLines={2} style={{ flex: 1 }}>{exerciseName(s.exerciseId)}</T>
                  {i === 0 && <Pill label="UP NEXT" />}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginLeft: 60 }}>
                  <T v="footnote" color={c.gold} weight="700" tabular>
                    {sug.weightKg ? `${fmtWeight(sug.weightKg, units)} × ${sug.reps ?? s.repMin}` : sug.durationSec ? `${sug.durationSec}s` : sug.reps ? tr('{n} reps', { n: sug.reps }) : tr('{n} reps', { n: `${s.repMin}–${s.repMax}` })}
                  </T>
                  <T v="footnote" color={c.text3} tabular>· {tr('{n} sets', { n: s.sets })}</T>
                  {sug.kind === 'increase' && sug.weightKg && last ? <Pill label={`+${fmtWeight(sug.weightKg - last, units)}`} color={c.green} icon={{ ios: 'arrow.up', web: 'arrow_upward' }} /> : null}
                  {sug.kind === 'reps' && <Pill label="+1 REP" color={c.green} />}
                  {sug.kind === 'deload' && <Pill label="DELOAD" color={c.blue} />}
                </View>
                {i === 0 && sug.kind !== 'first' && <T v="caption" color={c.text2} style={{ marginLeft: 60 }}>{sug.reason}</T>}
              </View>
            ))}
            {nextDay.slots.length > 5 && <T v="footnote" color={c.text3} style={{ marginLeft: 60 }}>{tr('+{n} more', { n: nextDay.slots.length - 5 })}</T>}
          </View>
          <Button title={tr('Start {name}', { name: tr(nextDay.name) })} icon={{ ios: 'play.fill', web: 'play_arrow' }} onPress={() => start({ day: nextDay })} />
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
            <T v="caption" color={c.text3} weight="700" style={{ letterSpacing: 1 }}>{tr(x.label).toUpperCase()} · {tr(x.sub).toUpperCase()}</T>
          </Card>
        ))}
      </View>

      {recentPrs.length > 0 && (
        <Card>
          <T v="headline">Recent PRs</T>
          {recentPrs.map((p, i) => (
            <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.orangeSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Trophy size={20} />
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
