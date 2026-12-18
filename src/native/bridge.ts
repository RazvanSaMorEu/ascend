import { AppState } from 'react-native';
import { useEffect, useMemo, useState } from 'react';

import { AscendNative } from '../../modules/ascend-native/src';
import { exerciseName, getExercise } from '@/lib/exercises';
import { fmtWeight, startOfWeek } from '@/lib/math';
import { suggest } from '@/lib/progression';
import { computeRanks, overallRank, TIER_COLOR } from '@/lib/standards';
import { dayStreak, exerciseHistory, finished, recentDays } from '@/lib/stats';
import type { Workout } from '@/lib/types';
import { age, useStore } from '@/store/store';

const DAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** Keeps the Home/Lock Screen widget and the workout Live Activity in step with the store. iOS only; no-op elsewhere. */
export function useNativeBridge() {
  const hydrated = useStore(s => s.hydrated);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state === 'active') setRefresh(v => v + 1); });
    return () => sub.remove();
  }, []);
  const preferences = useStore((s) => s.prefs);
  const workouts = useStore((s) => s.workouts);
  const program = useStore((s) => s.program);
  const profile = useStore((s) => s.profile);
  const units = useStore((s) => s.settings.units);
  const activeId = useStore((s) => s.activeId);
  const rest = useStore((s) => s.rest);

  const active = useMemo(() => workouts.find((w) => w.id === activeId && !w.endedAt) ?? null, [workouts, activeId]);

  // Widget data: recomputed when finished workouts, the program or the profile change.
  const doneKey = useMemo(() => finished(workouts).map((w) => w.id + w.updatedAt).join(','), [workouts]);
  useEffect(() => {
    if (!hydrated || !AscendNative.available) return;
    const streak = dayStreak(workouts);
    const days = recentDays(workouts, 7);
    const firstTrained = days.findIndex((d) => d.trained);
    const week = startOfWeek(Date.now());
    const ranks = computeRanks(workouts, { sex: profile.sex, bodyweightKg: profile.bodyweightKg, age: age(profile) });
    const overall = overallRank(ranks);
    const day = program?.days[program.nextDayIndex];
    const lifts = (day?.slots ?? []).slice(0, 4).map((s) => {
      const hist = exerciseHistory(workouts, s.exerciseId);
      const sug = suggest(s.exerciseId, hist, { units, incrementKg: preferences[s.exerciseId]?.incrementKg, sets: s.sets, repMin: s.repMin, repMax: s.repMax, goal: program?.inputs.goal, deload: !!program?.deloadWeek });
      const last = hist[0]?.topKg ?? 0;
      return {
        name: exerciseName(s.exerciseId),
        target: sug.weightKg ? `${fmtWeight(sug.weightKg, units)} × ${sug.reps ?? s.repMin}` : sug.durationSec ? `${sug.durationSec}s` : `${s.repMin}–${s.repMax} reps`,
        change: sug.kind === 'increase' && sug.weightKg && last ? `+${fmtWeight(sug.weightKg - last, units)}` : sug.kind === 'reps' ? '+1 rep' : sug.kind === 'deload' ? 'Deload' : null,
      };
    });
    AscendNative.setWidgetData({
      streak: streak.days,
      alive: streak.alive,
      trainedToday: streak.trainedToday,
      restLeft: streak.restLeft,
      weekDone: finished(workouts).filter((w) => w.startedAt >= week).length,
      weekTarget: program?.inputs.daysPerWeek ?? 3,
      days: days.map((d, i) => ({
        label: DAY[new Date(d.ts).getDay()],
        trained: d.trained,
        rest: !d.trained && firstTrained >= 0 && i > firstTrained && streak.alive,
        today: i === days.length - 1,
      })),
      next: day && program ? { name: day.name, focus: day.focus, week: program.weeksCompleted + 1, minutes: program.inputs.minutes, lifts, more: Math.max(0, day.slots.length - lifts.length) } : null,
      rank: overall.score > 0 ? overall.label : 'Unranked',
      rankColor: TIER_COLOR[overall.tier],
      active: active?.name ?? null,
      updatedAt: Date.now(),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, refresh, preferences, doneKey, program, profile, units, active?.name]);

  // Live Activity: follows the active workout and the rest timer.
  const liveKey = active ? `${active.id}|${progressKey(active)}|${rest?.endsAt ?? 0}` : '';
  useEffect(() => {
    if (!hydrated || !AscendNative.available) return;
    if (!active) {
      AscendNative.endActivity();
      return;
    }
    const all = active.exercises.flatMap((e) => e.sets.filter((s) => s.type !== 'warmup').map((s) => ({ e, s })));
    const doneSets = all.filter((x) => x.s.done).length;
    const current = active.exercises.find((e) => e.sets.some((s) => !s.done)) ?? active.exercises[active.exercises.length - 1];
    const pending = current?.sets.filter((s) => s.type !== 'warmup');
    const idx = pending ? pending.findIndex((s) => !s.done) : -1;
    const set = idx >= 0 ? pending![idx] : undefined;
    const ex = current ? getExercise(current.exerciseId) : undefined;
    const what = set?.weightKg ? `${fmtWeight(set.weightKg, units)} × ${set.reps ?? current?.target?.repMin ?? ''}` : set?.reps ? `${set.reps} reps` : current?.target ? `${current.target.repMin}–${current.target.repMax} reps` : '';
    const restOn = rest && rest.endsAt > Date.now();
    AscendNative.syncActivity({
      name: active.name,
      startedAt: active.startedAt,
      exercise: restOn ? `Next: ${ex?.name ?? 'set'}` : ex?.name ?? 'Workout',
      detail: current ? [`Set ${Math.min(idx >= 0 ? idx + 1 : pending!.length, pending!.length)} of ${pending!.length}`, what].filter(Boolean).join(' · ') : 'Add an exercise',
      doneSets,
      totalSets: all.length,
      restEndsAt: restOn ? rest!.endsAt : undefined,
      restStartedAt: restOn ? rest!.endsAt - rest!.duration * 1000 : undefined,
      restLabel: restOn ? rest!.label : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, liveKey]);
}

function progressKey(w: Workout) {
  return w.exercises.map((e) => e.exerciseId + ':' + e.sets.map((s) => `${s.done ? 1 : 0}${s.weightKg ?? ''}x${s.reps ?? ''}`).join('.')).join('/');
}
