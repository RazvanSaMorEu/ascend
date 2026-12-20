import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { exerciseName } from '@/lib/exercises';
import { dayKey, fmtDuration, fmtVolume, fmtWeight } from '@/lib/math';
import { finished, workingSets, workoutDuration, workoutVolume, weeklyVolumeSeries } from '@/lib/stats';
import { useStore } from '@/store/store';
import { BarChart } from '@/ui/charts';
import { Button, Card, Empty, Screen, Segmented, T } from '@/ui/kit';
import { plural, tr, uiLocale } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

export default function History() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const workouts = useStore((s) => s.workouts);
  const units = useStore((s) => s.settings.units);
  const [view, setView] = useState<'list' | 'stats'>('list');
  const done = useMemo(() => finished(workouts), [workouts]);
  const series = useMemo(() => weeklyVolumeSeries(workouts, 12), [workouts]);

  const months = useMemo(() => {
    const m = new Map<string, typeof done>();
    for (const w of done) {
      const k = new Date(w.startedAt).toLocaleDateString(uiLocale(), { month: 'long', year: 'numeric' });
      m.set(k, [...(m.get(k) ?? []), w]);
    }
    return [...m];
  }, [done]);

  return (
    <Screen>
      <View style={{ paddingTop: insets.top + space.sm, gap: space.md }}>
        <T v="largeTitle">History</T>
        <Segmented options={[{ label: 'Workouts', value: 'list' }, { label: 'Trends', value: 'stats' }]} value={view} onChange={setView} />
      </View>

      {!done.length && (
        <Empty ios="calendar" web="calendar_month" title="No workouts yet" body="Finished workouts show up here with every set, PR and note." action={<Button title="Start a workout" onPress={() => { useStore.getState().startWorkout(); router.push('/workout'); }} />} />
      )}

      {view === 'stats' && done.length > 0 && (
        <>
          <Card>
            <T v="headline">Weekly volume</T>
            <BarChart
              values={series.map((s) => s.volume)}
              labels={series.map((s) => tr('Week of {d}', { d: new Date(s.week).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }) }))}
              format={(v) => fmtVolume(v, units)}
            />
          </Card>
          <Card>
            <T v="headline">Sessions per week</T>
            <BarChart
              values={series.map((s) => s.sessions)}
              labels={series.map((s) => tr('Week of {d}', { d: new Date(s.week).toLocaleDateString(uiLocale(), { day: 'numeric', month: 'short' }) }))}
              format={(v) => `${v} session${v === 1 ? '' : 's'}`}
              color={c.greenFill}
            />
          </Card>
          <Heatmap days={new Set(done.map((w) => dayKey(w.startedAt)))} />
        </>
      )}

      {view === 'list' &&
        months.map(([month, list]) => (
          <View key={month} style={{ gap: space.sm }}>
            <T v="footnote" color={c.text2} style={{ marginLeft: space.lg, textTransform: 'uppercase' }}>{month} · {plural(list.length, ['workout', 'workouts'], ['antrenament', 'antrenamente', 'de antrenamente'])}</T>
            {list.map((w) => {
              const best = w.exercises
                .map((e) => ({ id: e.exerciseId, s: e.sets.filter((x) => x.type !== 'warmup').sort((a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0))[0] }))
                .filter((x) => x.s);
              return (
                <Card key={w.id} onPress={() => router.push({ pathname: '/session/[id]', params: { id: w.id } })}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ flex: 1 }}>
                      <T v="headline" numberOfLines={1}>{w.name}</T>
                      <T v="footnote" color={c.text2}>
                        {new Date(w.startedAt).toLocaleDateString(uiLocale(), { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtDuration(workoutDuration(w))}
                      </T>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T v="subhead" tabular>{fmtVolume(workoutVolume(w), units)}</T>
                      <T v="footnote" color={c.text2}>{tr('{n} sets', { n: workingSets(w) })}</T>
                    </View>
                  </View>
                  <View style={{ gap: 2 }}>
                    {best.slice(0, 4).map((b) => (
                      <T key={b.id} v="footnote" color={c.text2} numberOfLines={1}>
                        {exerciseName(b.id)} · {b.s.weightKg ? `${fmtWeight(b.s.weightKg, units)} × ` : ''}{b.s.reps ?? `${b.s.durationSec}s`}
                      </T>
                    ))}
                    {best.length > 4 && <T v="footnote" color={c.text3}>+{best.length - 4} more</T>}
                  </View>
                </Card>
              );
            })}
          </View>
        ))}
    </Screen>
  );
}

function Heatmap({ days }: { days: Set<string> }) {
  const c = useColors();
  const weeks = 18;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - ((today.getDay() + 6) % 7) - (weeks - 1) * 7);
  const cols = Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const dt = new Date(start);
      dt.setDate(start.getDate() + w * 7 + d);
      return { key: dayKey(dt.getTime()), future: dt > today };
    }),
  );
  return (
    <Card>
      <T v="headline">Last {weeks} weeks</T>
      <View style={{ flexDirection: 'row', gap: 3, justifyContent: 'center' }}>
        {cols.map((col, i) => (
          <View key={i} style={{ gap: 3 }}>
            {col.map((d) => (
              <Pressable key={d.key} accessibilityLabel={`${d.key}${days.has(d.key) ? ' trained' : ''}`}>
                <View style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: d.future ? 'transparent' : days.has(d.key) ? c.greenFill : c.fill }} />
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </Card>
  );
}
