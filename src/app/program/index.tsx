import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Photo } from '@/ui/guide';
import { exerciseName } from '@/lib/exercises';
import { alternativesFor, PATTERN_LABEL } from '@/lib/program';
import { gearFromAccess, gearSummary } from '@/lib/gear';
import { pickPrefs, useActiveWorkout, useStore } from '@/store/store';
import { Button, Card, Empty, IconButton, Screen, T } from '@/ui/kit';
import { useSheet } from '@/ui/sheet';
import { tr } from '@/lib/i18n';
import { MUSCLE_LABEL } from '@/lib/types';
import { space, useColors } from '@/ui/theme';

export default function ProgramScreen() {
  const c = useColors();
  const program = useStore((s) => s.program);
  const active = useActiveWorkout();
  const sheet = useSheet();
  const [open, setOpen] = useState<string | null>(program?.days[program.nextDayIndex]?.id ?? null);

  if (!program) {
    return (
      <Screen>
        <Empty ios="list.bullet.clipboard" web="assignment" title="No program" body="Build one in two minutes. It adapts every session to what you lifted last time." action={<Button title="Build a program" onPress={() => router.replace('/program/new')} />} />
      </Screen>
    );
  }

  const a = useStore.getState();
  const slotMenu = (dayId: string, slotId: string) => {
    const day = program.days.find((d) => d.id === dayId)!;
    const slot = day.slots.find((s) => s.id === slotId)!;
    const i = day.slots.indexOf(slot);
    const save = (slots: typeof day.slots) => a.updateProgramDay(dayId, { ...day, slots });
    const alts = alternativesFor(slot.pattern, program.inputs, pickPrefs(a.prefs)).filter((id) => !day.slots.some(s => s.exerciseId === id)).slice(0, 4);
    sheet.open({
      title: exerciseName(slot.exerciseId),
      message: tr('{n} sets × {a}–{b}, rest {r}s', { n: slot.sets, a: slot.repMin, b: slot.repMax, r: slot.restSec }),
      actions: [
        { label: 'Photos and form tips', onPress: () => router.push({ pathname: '/exercise/[id]', params: { id: slot.exerciseId } }) },
        ...alts.map((id) => ({ label: tr('Swap for {name}', { name: exerciseName(id) }), onPress: () => save(day.slots.map((s) => (s.id === slotId ? { ...s, exerciseId: id } : s))) })),
        { label: 'Swap for any exercise…', onPress: () => router.push({ pathname: '/picker', params: { mode: 'slot', dayId, slotId } }) },
        { label: 'One more set', onPress: () => save(day.slots.map((s) => (s.id === slotId ? { ...s, sets: Math.min(8, s.sets + 1) } : s))) },
        ...(slot.sets > 1 ? [{ label: 'One less set', onPress: () => save(day.slots.map((s) => (s.id === slotId ? { ...s, sets: s.sets - 1 } : s))) }] : []),
        { label: 'Rep range: lower (heavier)', onPress: () => save(day.slots.map((s) => (s.id === slotId ? { ...s, repMin: Math.max(3, s.repMin - 2), repMax: Math.max(5, s.repMax - 2) } : s))) },
        { label: 'Rep range: higher (lighter)', onPress: () => save(day.slots.map((s) => (s.id === slotId ? { ...s, repMin: s.repMin + 2, repMax: s.repMax + 2 } : s))) },
        ...(i > 0 ? [{ label: 'Move up', onPress: () => { const l = [...day.slots]; [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(l); } }] : []),
        {
          label: a.prefs[slot.exerciseId]?.favourite ? 'Unmark favourite' : 'Mark as favourite (programs pick it first)',
          onPress: () => a.setPrefs(slot.exerciseId, { favourite: !a.prefs[slot.exerciseId]?.favourite, avoid: false }),
        },
        ...(alts[0] ? [{
          label: tr('Never program this (swap for {name})', { name: exerciseName(alts[0]) }),
          onPress: () => { a.setPrefs(slot.exerciseId, { avoid: true, favourite: false }); save(day.slots.map((s) => (s.id === slotId ? { ...s, exerciseId: alts[0] } : s))); },
        }] : []),
        { label: 'Remove from day', destructive: true, onPress: () => save(day.slots.filter((s) => s.id !== slotId)) },
      ],
    });
  };

  return (
    <Screen>
      <Card>
        <T v="title2">{tr('{n}-day {split}', { n: program.days.length, split: tr(program.split) })}</T>
        <T v="footnote" color={c.text2}>
          {tr('Week {n}', { n: program.weeksCompleted + 1 })}{program.deloadWeek ? ' · ' + tr('deload week') : ''} · {tr('{n} min sessions', { n: program.inputs.minutes })}
          {program.inputs.focus.length ? ` · ${tr('focus')}: ${program.inputs.focus.map((m) => MUSCLE_LABEL[m]).join(', ')}` : ''}
          {` · ${gearSummary(program.inputs.gear?.length ? program.inputs.gear : gearFromAccess(program.inputs.equipment))}`}
        </T>
        <T v="footnote" color={c.text2}>
          Weights adjust every session: hit the top of the rep range on every set and it goes up. Every 6th week is a lighter deload week.
        </T>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="Rebuild" kind="secondary" small onPress={() => router.push('/program/new')} />
          <Button
            title={program.deloadWeek ? 'End deload' : 'Deload this week'}
            kind="secondary"
            small
            onPress={() => a.setProgram({ ...program, deloadWeek: !program.deloadWeek })}
          />
          <Button
            title="Remove"
            kind="plain"
            small
            onPress={() => sheet.confirm('Remove program?', 'You can still log freely. History and ranks stay.', 'Remove', () => { a.setProgram(null); router.back(); })}
          />
        </View>
      </Card>

      {program.days.map((d, di) => {
        const next = di === program.nextDayIndex;
        const expanded = open === d.id;
        return (
          <Card key={d.id}>
            <Pressable onPress={() => setOpen(expanded ? null : d.id)} style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityRole="button">
              <View style={{ flex: 1 }}>
                <T v="caption" color={next ? c.tint : c.text2}>{tr('DAY {n}', { n: di + 1 })}{next ? ' · ' + tr('UP NEXT') : ''}</T>
                <T v="headline">{d.name}</T>
                <T v="footnote" color={c.text2}>{tr(d.focus)} · {tr('{n} exercises', { n: d.slots.length })}</T>
              </View>
              <T color={c.text3}>{expanded ? '▾' : '▸'}</T>
            </Pressable>
            {expanded && (
              <>
                {d.slots.map((s) => (
                  <Pressable key={s.id} onPress={() => slotMenu(d.id, s.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: 4 }} accessibilityRole="button">
                    <Photo id={s.exerciseId}/>
                    <View style={{ flex: 1 }}>
                      <T v="subhead" numberOfLines={1}>{exerciseName(s.exerciseId)}</T>
                      <T v="caption" color={c.text2}>{PATTERN_LABEL[s.pattern as keyof typeof PATTERN_LABEL] ?? tr('Extra')} · {tr('rest {r}s', { r: s.restSec })}</T>
                    </View>
                    <T v="subhead" color={c.text2} tabular>{s.sets} × {s.repMin}–{s.repMax}</T>
                  </Pressable>
                ))}
                <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
                  <Button
                    title={active ? tr('Workout in progress') : tr('Start {name}', { name: tr(d.name) })}
                    disabled={!!active}
                    style={{ flex: 1 }}
                    onPress={() => {
                      a.setProgram({ ...program, nextDayIndex: di });
                      a.startWorkout({ day: d });
                      router.push('/workout');
                    }}
                  />
                  <IconButton ios="plus.circle" web="add_circle" label={`Add exercise to ${d.name}`} size={28} onPress={() => router.push({ pathname: '/picker', params: { mode: 'addslot', dayId: d.id } })} />
                </View>
              </>
            )}
          </Card>
        );
      })}
      <T v="caption" color={c.text3} center>Tier 1 = main lift (heavy), 2 = secondary, 3 = accessory. Tap an exercise to swap or adjust it.</T>
      {sheet.element}
    </Screen>
  );
}
