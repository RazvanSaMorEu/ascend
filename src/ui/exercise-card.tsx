import { router } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { getExercise } from '@/lib/exercises';
import { fmtWeight, fromDisplay, toDisplay, warmupSets } from '@/lib/math';
import { Guide, Photo } from '@/ui/guide';
import { defaultRange, suggest } from '@/lib/progression';
import { exerciseHistory } from '@/lib/stats';
import type { SetType, WorkSet, WorkoutExercise } from '@/lib/types';
import { useStore } from '@/store/store';
import { haptic, Icon, IconButton, T } from './kit';
import type { useSheet } from './sheet';
import { tr } from '@/lib/i18n';
import { radius, space, useColors } from './theme';

const TYPE_LABEL: Record<SetType, string> = { normal: '', warmup: 'W', drop: 'D', failure: 'F' };
const TYPES: SetType[] = ['normal', 'warmup', 'drop', 'failure'];

type Props = {
  workoutId: string;
  we: WorkoutExercise;
  index: number;
  count: number;
  superset?: { color: string; first: boolean; last: boolean };
  sheet: ReturnType<typeof useSheet>;
  editing?: boolean; // past workout
};

export const ExerciseCard = memo(function ExerciseCard({ workoutId, we, index, count, superset, sheet, editing }: Props) {
  const c = useColors();
  const ex = getExercise(we.exerciseId);
  const units = useStore((s) => s.settings.units);
  const effort = useStore((s) => s.settings.effort);
  const barKg = useStore((s) => s.settings.barKg);
  const workouts = useStore((s) => s.workouts);
  const goal = useStore((s) => s.profile.goal);
  const deload = useStore((s) => !!s.program?.deloadWeek);
  const a = useStore.getState();

  const incrementKg = useStore(s => s.prefs[we.exerciseId]?.incrementKg);
  const history = useMemo(() => exerciseHistory(workouts, we.exerciseId, workoutId), [workouts, we.exerciseId, workoutId]);
  const last = history[0];
  const tip = useMemo(() => {
    if (editing) return null;
    const [mn, mx] = defaultRange(ex, goal);
    return suggest(we.exerciseId, history, {
      units, incrementKg, sets: we.target?.sets, repMin: we.target?.repMin || mn, repMax: we.target?.repMax || mx, goal, deload: deload && !!we.target,
    });
  }, [editing, incrementKg, ex, goal, we.exerciseId, history, units, we.target, deload]);

  const load = ex?.load ?? 'weight';
  const timed = load === 'timed' || load === 'cardio';
  let workingNo = 0;

  const menu = () =>
    sheet.open({
      title: ex?.name,
      actions: [
        { label: 'Exercise details & history', onPress: () => router.push({ pathname: '/exercise/[id]', params: { id: we.exerciseId } }) },
        { label: 'Replace exercise', onPress: () => router.push({ pathname: '/picker', params: { mode: 'replace', workoutId, weId: we.id } }) },
        ...(!timed && load === 'weight' && !editing
          ? [{
              label: 'Add warm-up sets',
              onPress: () => {
                const work = we.sets.find((s) => s.type !== 'warmup')?.weightKg ?? tip?.weightKg;
                if (!work) return;
                const step = units === 'kg' ? 2.5 : fromDisplay(5, 'lb');
                const bar = ex?.equipment === 'barbell' ? barKg : step * 2;
                a.addWarmups(workoutId, we.id, warmupSets(work, bar, step));
              },
            }]
          : []),
        { label: we.supersetId ? 'Remove from superset' : 'Superset with next exercise', onPress: () => a.toggleSuperset(workoutId, we.id) },
        { label: 'Add exercise to this superset', onPress: () => router.push({ pathname: '/picker', params: { mode: 'superset', workoutId, weId: we.id } }) },
        ...(!editing ? [{ label: tr('Rest time ({s}s)', { s: we.restSec ?? a.prefs[we.exerciseId]?.restSec ?? a.settings.defaultRestSec }), onPress: () => restMenu() }] : []),
        ...(index > 0 ? [{ label: 'Move up', onPress: () => a.moveExercise(workoutId, we.id, -1) }] : []),
        ...(index < count - 1 ? [{ label: 'Move down', onPress: () => a.moveExercise(workoutId, we.id, 1) }] : []),
        { label: 'Remove exercise', destructive: true, onPress: () => a.removeExercise(workoutId, we.id) },
      ],
    });

  const restMenu = () =>
    sheet.open({
      title: 'Rest after each set',
      actions: [45, 60, 90, 120, 150, 180, 240, 300].map((s) => ({
        label: s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`,
        selected: (we.restSec ?? a.settings.defaultRestSec) === s,
        onPress: () => {
          a.updateExercise(workoutId, we.id, { restSec: s });
          a.setPrefs(we.exerciseId, { restSec: s });
        },
      })),
    });

  const setMenu = (s: WorkSet) =>
    sheet.open({
      title: 'Set type',
      actions: [
        ...TYPES.map((t) => ({
          label: { normal: 'Working set', warmup: 'Warm-up (W)', drop: 'Drop set (D)', failure: 'To failure (F)' }[t],
          selected: s.type === t,
          onPress: () => a.updateSet(workoutId, we.id, s.id, { type: t }),
        })),
        { label: 'Delete set', destructive: true, onPress: () => a.removeSet(workoutId, we.id, s.id) },
      ],
    });

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.card, borderColor: c.border },
        superset && { borderLeftWidth: 4, borderLeftColor: superset.color },
        superset && !superset.first && { borderTopLeftRadius: 4, borderTopRightRadius: 4, marginTop: -space.md + 3 },
        superset && !superset.last && { borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
      ]}>
      <View style={styles.head}>
        <Photo id={we.exerciseId}/>
        <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: we.exerciseId } })} accessibilityRole="link">
          {superset?.first && <T v="caption" color={superset.color} weight="700">SUPERSET</T>}
          <T v="headline">{ex?.name ?? we.exerciseId}</T>
          {we.target?.repMin ? (
            <T v="footnote" color={c.tint} weight="700">
              {we.target.sets} × {timed ? `${we.target.repMin}–${we.target.repMax}s` : `${we.target.repMin}–${we.target.repMax}`}
              {deload && !editing ? ' · deload' : ''}
            </T>
          ) : null}
        </Pressable>
        <IconButton ios="ellipsis.circle" web="more_horiz" label={`Options for ${ex?.name}`} onPress={menu} size={22} />
      </View>

      {ex && !editing && <Guide key={ex.id} ex={ex} compact/>}
      {tip && (
        <View style={[styles.tip, { backgroundColor: c.card2 }]}>
          <Icon
            ios={tip.kind === 'increase' ? 'arrow.up.circle.fill' : tip.kind === 'deload' ? 'arrow.down.circle.fill' : 'lightbulb.fill'}
            web={tip.kind === 'increase' ? 'arrow_circle_up' : tip.kind === 'deload' ? 'arrow_circle_down' : 'lightbulb'}
            size={16}
            color={tip.kind === 'increase' ? c.tint : tip.kind === 'deload' ? c.orange : c.text2}
          />
          <T v="footnote" color={c.text2} style={{ flex: 1 }}>{tip.reason}</T>
        </View>
      )}

      <View style={styles.colHead}>
        <T v="caption" color={c.text3} style={styles.cSet}>SET</T>
        <T v="caption" color={c.text3} style={styles.cPrev} numberOfLines={1}>PREV</T>
        {!timed && <T v="caption" color={c.text3} style={styles.cIn}>{load === 'bodyweight' ? `+${units}` : units.toUpperCase()}</T>}
        <T v="caption" color={c.text3} style={styles.cIn}>{timed ? 'SEC' : 'REPS'}</T>
        {effort !== 'off' && !timed && <T v="caption" color={c.text3} style={styles.cEff}>{effort.toUpperCase()}</T>}
        <View style={styles.cDone} />
      </View>

      {we.sets.map((s, i) => {
        if (s.type !== 'warmup') workingNo++;
        const prev = last?.sets.filter((x) => x.type === s.type)[s.type === 'warmup' ? i : workingNo - 1];
        return (
          <SetRow
            key={s.id}
            set={s}
            label={s.type === 'normal' ? String(workingNo) : TYPE_LABEL[s.type]}
            prev={prev}
            timed={timed}
            bodyweight={load === 'bodyweight'}
            effort={effort}
            onLabel={() => setMenu(s)}
            onChange={(p) => a.updateSet(workoutId, we.id, s.id, p)}
            onDone={() => {
              haptic(s.done ? 'light' : 'medium');
              a.completeSet(workoutId, we.id, s.id);
            }}
          />
        );
      })}

      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Pressable
          onPress={() => a.addSet(workoutId, we.id)}
          accessibilityRole="button"
          accessibilityLabel={`Add set to ${ex?.name}`}
          style={({ pressed }) => [styles.addSet, { backgroundColor: c.card2, opacity: pressed ? 0.6 : 1 }]}>
          <Icon ios="plus" web="add" size={14} color={c.text} weight="bold" />
          <T v="footnote" weight="700">Add set</T>
        </Pressable>
        {!timed && (
          <Pressable
            onPress={() => a.addSet(workoutId, we.id, 'drop')}
            accessibilityRole="button"
            accessibilityLabel={`Add drop set to ${ex?.name}`}
            style={({ pressed }) => [styles.addSet, { flexShrink: 0, flexGrow: 0, minWidth: 96, paddingHorizontal: space.md, backgroundColor: c.card2, opacity: pressed ? 0.6 : 1 }]}>
            <T v="footnote" weight="700" color={c.text2} numberOfLines={1}>Drop set</T>
          </Pressable>
        )}
      </View>
      {we.note ? <T v="footnote" color={c.text2}>“{we.note}”</T> : null}
    </View>
  );
});

function SetRow({
  set, label, prev, timed, bodyweight, effort, onLabel, onChange, onDone,
}: {
  set: WorkSet; label: string; prev?: WorkSet; timed: boolean; bodyweight: boolean; effort: string;
  onLabel: () => void; onChange: (p: Partial<WorkSet>) => void; onDone: () => void;
}) {
  const c = useColors();
  const units = useStore((s) => s.settings.units);
  const done = set.done;
  const prevText = prev
    ? timed
      ? `${prev.durationSec ?? 0}s`
      : `${prev.weightKg ? fmtWeight(prev.weightKg, units, false) + ' × ' : bodyweight ? 'BW × ' : ''}${prev.reps ?? 0}`
    : '—';
  const effVal = effort === 'rpe' ? set.rpe : set.rir;
  return (
    <View style={[styles.setRow, done && { backgroundColor: c.tintSoft }]}>
      <Pressable onPress={onLabel} onLongPress={onLabel} accessibilityRole="button" accessibilityLabel={`Set ${label} options`} style={[styles.cSet, styles.setLabel, { backgroundColor: set.type === 'normal' ? 'transparent' : set.type === 'warmup' ? c.orangeSoft : set.type === 'failure' ? c.redSoft : c.card2 }]}>
        <T v="footnote" weight="700" color={set.type === 'warmup' ? c.orange : set.type === 'failure' ? c.red : done ? c.tint : c.text2}>{label}</T>
      </Pressable>
      <Pressable
        style={styles.cPrev}
        onPress={() => prev && onChange(timed ? { durationSec: prev.durationSec } : { weightKg: prev.weightKg, reps: prev.reps })}
        accessibilityLabel={`Previous ${prevText}, tap to copy`}>
        <T v="footnote" color={c.text3} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>{prevText}</T>
      </Pressable>
      {!timed && (
        <NumInput
          value={set.weightKg != null ? toDisplay(set.weightKg, units) : undefined}
          decimals
          onCommit={(v) => onChange({ weightKg: v == null ? undefined : fromDisplay(v, units) })}
          label={`Weight set ${label}`}
          done={done}
        />
      )}
      <NumInput
        value={timed ? set.durationSec : set.reps}
        onCommit={(v) => onChange(timed ? { durationSec: v } : { reps: v })}
        label={`${timed ? 'Seconds' : 'Reps'} set ${label}`}
        done={done}
      />
      {effort !== 'off' && !timed && (
        <NumInput
          value={effVal}
          decimals={effort === 'rpe'}
          small
          onCommit={(v) => onChange(effort === 'rpe' ? { rpe: v == null ? undefined : Math.min(10, Math.max(5, v)) } : { rir: v == null ? undefined : Math.min(6, Math.max(0, v)) })}
          label={`${effort.toUpperCase()} set ${label}`}
          done={done}
          placeholder={effort === 'rpe' ? '8' : '2'}
        />
      )}
      <Pressable
        onPress={onDone}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Complete set ${label}`}
        hitSlop={6}
        style={[styles.cDone, styles.check, { backgroundColor: done ? c.tint : c.card2 }]}>
        <Icon ios="checkmark" web="check" size={16} color={done ? c.onTint : c.text3} weight="bold" />
      </Pressable>
    </View>
  );
}

function NumInput({ value, onCommit, decimals, label, done, small, placeholder }: { value?: number; onCommit: (v?: number) => void; decimals?: boolean; label: string; done: boolean; small?: boolean; placeholder?: string }) {
  const c = useColors();
  const fmt = (v?: number) => (v == null || Number.isNaN(v) ? '' : String(Math.round(v * 100) / 100));
  const [text, setText] = useState(fmt(value));
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      value={focused ? text : fmt(value)}
      onChangeText={(t) => setText(t.replace(',', '.').replace(decimals ? /[^0-9.]/g : /[^0-9]/g, ''))}
      onFocus={() => { setText(fmt(value)); setFocused(true); }}
      onBlur={() => {
        setFocused(false);
        const n = parseFloat(text);
        onCommit(text === '' || Number.isNaN(n) ? undefined : n);
      }}
      selectTextOnFocus
      keyboardType={decimals ? 'decimal-pad' : 'number-pad'}
      returnKeyType="done"
      placeholder={placeholder ?? '–'}
      placeholderTextColor={c.text3}
      accessibilityLabel={label}
      style={[small ? styles.cEff : styles.cIn, styles.input, { backgroundColor: done ? 'transparent' : c.card2, color: c.text }]}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: space.md, gap: space.md, borderWidth: 1 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, paddingHorizontal: space.xs, paddingTop: space.xs },
  tip: { flexDirection: 'row', gap: space.sm, alignItems: 'center', paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md },
  colHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.xs },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.xs, paddingVertical: space.xs, borderRadius: radius.md },
  cSet: { width: 28, textAlign: 'center' },
  cPrev: { flex: 1, minWidth: 40 },
  cIn: { width: 60, textAlign: 'center' },
  cEff: { width: 40, textAlign: 'center' },
  cDone: { width: 44, alignItems: 'center' },
  setLabel: { height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  input: { height: 44, borderRadius: 12, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  check: { height: 44, borderRadius: 12, justifyContent: 'center' },
  addSet: { flex: 1, flexDirection: 'row', gap: space.xs, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
