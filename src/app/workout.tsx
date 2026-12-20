import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fmtClock, fmtVolume } from '@/lib/math';
import { workingSets, workoutVolume } from '@/lib/stats';
import { useActiveWorkout, useStore } from '@/store/store';
import { ExerciseCard } from '@/ui/exercise-card';
import { Button, haptic, IconButton, T, ProgressBar } from '@/ui/kit';
import { RestBar, useNow } from '@/ui/rest';
import { useSheet } from '@/ui/sheet';
import { plural, tr } from '@/lib/i18n';
import { space, useColors } from '@/ui/theme';

const SUPERSET_COLORS = ['#FFAA45', '#6AA8FF', '#FF6B9E', '#4ADE80', '#B98CFF'];

function KeepAwake() {
  useKeepAwake();
  return null;
}

export default function WorkoutScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const w = useActiveWorkout();
  const keepAwake = useStore((s) => s.settings.keepAwake);
  const units = useStore((s) => s.settings.units);
  const sheet = useSheet();
  const now = useNow(true, 1000);
  const [name, setName] = useState(w?.name ?? '');

  const groups = useMemo(() => {
    const map = new Map<string, number>();
    let n = 0;
    for (const e of w?.exercises ?? []) if (e.supersetId && !map.has(e.supersetId)) map.set(e.supersetId, n++);
    return map;
  }, [w?.exercises]);

  if (!w) return <Redirect href="/" />;

  const total = w.exercises.reduce((t, e) => t + e.sets.length, 0);
  const done = w.exercises.reduce((t, e) => t + e.sets.filter((s) => s.done).length, 0);

  const finish = () => {
    const a = useStore.getState();
    const go = () => {
      haptic('success');
      a.finishWorkout(w.id);
      router.replace({ pathname: '/session/[id]', params: { id: w.id, celebrate: '1' } });
    };
    if (!done) {
      sheet.confirm('Nothing logged yet', 'Tick off at least one set, or discard this workout.', 'Discard workout', () => {
        a.discardWorkout(w.id);
        router.back();
      });
      return;
    }
    if (done < total) {
      sheet.open({
        title: 'Finish workout?',
        message: plural(total - done, ['set not ticked off will be dropped.', 'sets not ticked off will be dropped.'], ['set nebifat va fi eliminat.', 'seturi nebifate vor fi eliminate.', 'de seturi nebifate vor fi eliminate.']),
        actions: [{ label: 'Finish', onPress: go }],
      });
      return;
    }
    go();
  };

  const more = () =>
    sheet.open({
      actions: [
        {
          label: 'Discard workout',
          destructive: true,
          onPress: () =>
            setTimeout(
              () =>
                sheet.confirm('Discard workout?', 'Everything logged in this session will be deleted.', 'Discard', () => {
                  useStore.getState().discardWorkout(w.id);
                  router.back();
                }),
              350,
            ),
        },
      ],
    });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {keepAwake && Platform.OS !== 'web' && <KeepAwake />}
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: space.lg, paddingBottom: space.sm, backgroundColor: c.bg, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <IconButton ios="chevron.down" web="expand_more" label="Minimise workout" onPress={() => router.back()} size={22} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T v="title2" tabular>{fmtClock((now - w.startedAt) / 1000)}</T>
            <T v="caption" color={c.text3} weight="700" tabular>
              {done}/{total} sets · {fmtVolume(workoutVolume(w), units)}
            </T>
          </View>
          <IconButton ios="ellipsis.circle" web="more_horiz" label="Workout options" onPress={more} size={22} />
          <Button title="Finish" small onPress={finish} />
        </View>
        <ProgressBar value={total ? done / total : 0} height={4} />
      </View>
      <ScrollView
        contentContainerStyle={{ padding: space.lg, paddingBottom: insets.bottom + 160, gap: space.md, maxWidth: 720, width: '100%', alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive">
        <TextInput
          value={name}
          onChangeText={setName}
          onBlur={() => useStore.getState().updateWorkout(w.id, { name: name.trim() || w.name })}
          style={{ fontSize: 32, fontWeight: '700', letterSpacing: -0.8, color: c.text, paddingVertical: 4 }}
          accessibilityLabel="Workout name"
        />
        <TextInput
          defaultValue={w.note}
          onEndEditing={(e) => useStore.getState().updateWorkout(w.id, { note: e.nativeEvent.text.trim() || undefined })}
          onBlur={(e) => {
            const t = (e as unknown as { target?: { value?: string } }).target?.value;
            if (typeof t === 'string') useStore.getState().updateWorkout(w.id, { note: t.trim() || undefined });
          }}
          placeholder="Notes (how you felt, sleep, gym…)"
          placeholderTextColor={c.text3}
          multiline
          style={{ fontSize: 16, color: c.text2, paddingVertical: 2 }}
          accessibilityLabel="Workout notes"
        />
        {useStore.getState().program?.deloadWeek && w.programDayId && (
          <T v="footnote" color={c.orange}>Deload week: weights are lighter on purpose. Recover now, beat your numbers next week.</T>
        )}
        {w.exercises.map((we, i) => {
          const g = we.supersetId ? groups.get(we.supersetId) : undefined;
          const prevSame = we.supersetId && w.exercises[i - 1]?.supersetId === we.supersetId;
          const nextSame = we.supersetId && w.exercises[i + 1]?.supersetId === we.supersetId;
          return (
            <ExerciseCard
              key={we.id}
              workoutId={w.id}
              we={we}
              index={i}
              count={w.exercises.length}
              sheet={sheet}
              superset={g != null ? { color: SUPERSET_COLORS[g % SUPERSET_COLORS.length], first: !prevSame, last: !nextSame } : undefined}
            />
          );
        })}
        {!w.exercises.length && (
          <View style={{ alignItems: 'center', paddingVertical: space.xxl, gap: space.sm }}>
            <T v="title3">Empty workout</T>
            <T color={c.text2} center>Add your first exercise. Ascend remembers your last numbers and fills them in.</T>
          </View>
        )}
        <Button title="Add exercise" kind="secondary" icon={{ ios: 'plus', web: 'add' }} onPress={() => router.push({ pathname: '/picker', params: { mode: 'add', workoutId: w.id } })} />
        {total > 0 && <T v="footnote" color={c.text3} center>{workingSets(w)} working sets done. Tap a set number to change its type.</T>}
      </ScrollView>
      <RestBar />
      {sheet.element}
    </KeyboardAvoidingView>
  );
}
