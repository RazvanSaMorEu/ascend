import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Share, View } from 'react-native';

import { exerciseName } from '@/lib/exercises';
import { fmtDuration, fmtVolume, fmtWeight } from '@/lib/math';
import { computeRanks } from '@/lib/standards';
import { prsInWorkout, workingSets, workoutDuration, workoutVolume } from '@/lib/stats';
import { MUSCLE_LABEL } from '@/lib/types';
import { age, useStore } from '@/store/store';
import { ExerciseCard } from '@/ui/exercise-card';
import { Button, Card, IconButton, Screen, Stat, T } from '@/ui/kit';
import { RankBadge } from '@/ui/rank';
import { useSheet } from '@/ui/sheet';
import { space, useColors } from '@/ui/theme';

export default function Session() {
  const c = useColors();
  const { id, celebrate } = useLocalSearchParams<{ id: string; celebrate?: string }>();
  const workouts = useStore((s) => s.workouts);
  const profile = useStore((s) => s.profile);
  const units = useStore((s) => s.settings.units);
  const sheet = useSheet();
  const [editing, setEditing] = useState(false);
  const w = workouts.find((x) => x.id === id);

  const prs = useMemo(() => (w ? prsInWorkout(workouts, w) : []), [w, workouts]);
  const rankUps = useMemo(() => {
    if (!w || !celebrate) return [];
    const body = { sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) };
    const before = computeRanks(workouts.filter((x) => x.id !== w.id), body);
    const after = computeRanks(workouts, body);
    return (Object.keys(after) as (keyof typeof after)[])
      .filter((m) => after[m].label !== before[m].label && after[m].score > before[m].score)
      .map((m) => ({ m, from: before[m], to: after[m] }));
  }, [w, workouts, celebrate, profile]);

  if (!w || w.deleted) {
    return (
      <Screen>
        <T color={c.text2}>This workout was deleted.</T>
      </Screen>
    );
  }

  const share = () => {
    const lines = [
      `${w.name}: ${new Date(w.startedAt).toLocaleDateString()}`,
      `${fmtDuration(workoutDuration(w))} · ${fmtVolume(workoutVolume(w), units)} · ${workingSets(w)} sets`,
      '',
      ...w.exercises.map((e) => `${exerciseName(e.exerciseId)}: ${e.sets.filter((s) => s.type !== 'warmup').map((s) => (s.weightKg ? `${fmtWeight(s.weightKg, units, false)}×${s.reps}` : s.reps ? `${s.reps}` : `${s.durationSec}s`)).join(', ')}`),
      ...(prs.length ? ['', `🏆 ${prs.length} PR${prs.length > 1 ? 's' : ''}`] : []),
      '',
      'Logged with Ascend',
    ];
    Share.share({ message: lines.join('\n') });
  };

  const menu = () =>
    sheet.open({
      actions: [
        { label: editing ? 'Done editing' : 'Edit sets', onPress: () => setEditing(!editing) },
        { label: 'Repeat this workout', onPress: () => { useStore.getState().startWorkout({ copyOf: w.id, name: w.name }); router.push('/workout'); } },
        { label: 'Share as text', onPress: share },
        {
          label: 'Delete workout',
          destructive: true,
          onPress: () => setTimeout(() => sheet.confirm('Delete workout?', 'This removes it from your history and ranks.', 'Delete', () => { useStore.getState().deleteWorkout(w.id); router.back(); }), 350),
        },
      ],
    });

  return (
    <>
      <Stack.Screen options={{ title: celebrate ? 'Workout complete' : w.name, headerRight: () => <IconButton ios="ellipsis.circle" web="more_horiz" label="Workout options" onPress={menu} /> }} />
      <Screen>
        {celebrate && (
          <Card style={{ alignItems: 'center', backgroundColor: c.tintSoft }}>
            <T v="largeTitle">{prs.length ? '🏆' : '💪'}</T>
            <T v="title2" center>{prs.length ? `${prs.length} new PR${prs.length > 1 ? 's' : ''}!` : 'Nice work'}</T>
            <T color={c.text2} center>{w.name} · {new Date(w.startedAt).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</T>
          </Card>
        )}
        {rankUps.map((r) => (
          <Card key={r.m} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <RankBadge rank={r.to} size={48} />
            <View style={{ flex: 1 }}>
              <T v="caption" color={c.text2}>RANK UP</T>
              <T v="headline">{MUSCLE_LABEL[r.m]}: {r.to.label}</T>
              <T v="footnote" color={c.text2}>from {r.from.score > 0 ? r.from.label : 'Unranked'}</T>
            </View>
          </Card>
        ))}
        <Card>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Stat label="Time" value={fmtDuration(workoutDuration(w))} />
            <Stat label="Volume" value={fmtVolume(workoutVolume(w), units)} />
            <Stat label="Sets" value={String(workingSets(w))} />
          </View>
          {w.note ? <T v="footnote" color={c.text2}>📝 {w.note}</T> : null}
        </Card>
        {prs.length > 0 && (
          <Card>
            <T v="headline">Personal records</T>
            {prs.map((p, i) => (
              <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <T v="subhead" style={{ flex: 1 }} numberOfLines={1}>{exerciseName(p.exerciseId)}</T>
                <T v="subhead" color={c.green} weight="600">
                  {p.kind === 'e1rm' ? `est. 1RM ${fmtWeight(p.value, units)}` : p.kind === 'weight' ? `${fmtWeight(p.value, units)} top set` : p.kind === 'reps' ? `${p.value} reps` : `${fmtVolume(p.value, units)} volume`}
                </T>
              </View>
            ))}
          </Card>
        )}
        {editing
          ? w.exercises.map((we, i) => <ExerciseCard key={we.id} workoutId={w.id} we={we} index={i} count={w.exercises.length} sheet={sheet} editing />)
          : w.exercises.map((we) => (
              <Card key={we.id} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: we.exerciseId } })}>
                <T v="headline" color={c.tint}>{exerciseName(we.exerciseId)}</T>
                {we.sets.map((s, i) => (
                  <View key={s.id} style={{ flexDirection: 'row', gap: space.md }}>
                    <T v="subhead" color={s.type === 'warmup' ? c.orange : c.text2} style={{ width: 24 }}>{s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'F' : i + 1 - we.sets.filter((x, j) => j < i && x.type === 'warmup').length}</T>
                    <T v="subhead" tabular style={{ flex: 1 }}>
                      {s.durationSec ? `${s.durationSec}s` : `${s.weightKg ? fmtWeight(s.weightKg, units) + ' × ' : ''}${s.reps ?? 0} reps`}
                      {s.rir != null ? ` · ${s.rir} RIR` : s.rpe != null ? ` · RPE ${s.rpe}` : ''}
                    </T>
                  </View>
                ))}
              </Card>
            ))}
        {editing && <Button title="Add exercise" kind="secondary" onPress={() => router.push({ pathname: '/picker', params: { mode: 'add', workoutId: w.id } })} />}
        {celebrate && <Button title="Done" onPress={() => router.dismissTo('/')} />}
      </Screen>
      {sheet.element}
    </>
  );
}
