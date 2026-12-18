import { getExercise } from './exercises';
import { dayKey, e1rm, rirOf, startOfWeek } from './math';
import type { Muscle, WorkSet, Workout, WorkoutExercise } from './types';
import { MUSCLES } from './types';

export const finished = (ws: Workout[]) =>
  ws.filter((w) => !w.deleted && w.endedAt).sort((a, b) => b.startedAt - a.startedAt);

export const isWorking = (s: WorkSet) => s.done && s.type !== 'warmup';

export function setVolume(s: WorkSet) {
  return isWorking(s) ? (s.weightKg ?? 0) * (s.reps ?? 0) : 0;
}

export function workoutVolume(w: Workout) {
  return w.exercises.reduce((t, e) => t + e.sets.reduce((u, s) => u + setVolume(s), 0), 0);
}

export function workingSets(w: Workout) {
  return w.exercises.reduce((t, e) => t + e.sets.filter(isWorking).length, 0);
}

export function bestSetE1rm(we: WorkoutExercise) {
  let best = 0;
  for (const s of we.sets) if (isWorking(s) && s.weightKg && s.reps && s.reps <= 20) best = Math.max(best, e1rm(s.weightKg, s.reps, rirOf(s)));
  return best;
}

export type ExerciseSession = { workoutId: string; date: number; sets: WorkSet[]; e1rm: number; topKg: number; volume: number; note?: string };

/** Sessions for one exercise, newest first. */
export function exerciseHistory(workouts: Workout[], exerciseId: string, excludeWorkoutId?: string): ExerciseSession[] {
  const out: ExerciseSession[] = [];
  for (const w of finished(workouts)) {
    if (w.id === excludeWorkoutId) continue;
    for (const we of w.exercises) {
      if (we.exerciseId !== exerciseId) continue;
      const sets = we.sets.filter((s) => s.done);
      if (!sets.length) continue;
      out.push({
        workoutId: w.id,
        date: w.startedAt,
        sets,
        e1rm: bestSetE1rm(we),
        topKg: Math.max(0, ...sets.filter(isWorking).map((s) => s.weightKg ?? 0)),
        volume: sets.reduce((t, s) => t + setVolume(s), 0),
        note: we.note,
      });
    }
  }
  return out;
}

export type PR = { exerciseId: string; kind: 'e1rm' | 'weight' | 'reps' | 'volume'; value: number; reps?: number; date: number; workoutId: string };

/** PRs set in `w` compared with everything before it. */
export function prsInWorkout(all: Workout[], w: Workout): PR[] {
  const prs: PR[] = [];
  const before = finished(all).filter((x) => x.startedAt < w.startedAt && x.id !== w.id);
  for (const we of w.exercises) {
    const sets = we.sets.filter(isWorking);
    if (!sets.length) continue;
    const hist = exerciseHistory(before, we.exerciseId);
    const ex = getExercise(we.exerciseId);
    const best = bestSetE1rm(we);
    const top = Math.max(0, ...sets.map((s) => s.weightKg ?? 0));
    const vol = sets.reduce((t, s) => t + setVolume(s), 0);
    const maxReps = Math.max(0, ...sets.map((s) => s.reps ?? 0));
    if (!hist.length) continue; // first time isn't a PR, it's a baseline
    const hBest = Math.max(...hist.map((h) => h.e1rm));
    const hTop = Math.max(...hist.map((h) => h.topKg));
    const hVol = Math.max(...hist.map((h) => h.volume));
    const hReps = Math.max(...hist.flatMap((h) => h.sets.filter(isWorking).map((s) => s.reps ?? 0)));
    if (ex?.load === 'weight' || (top > 0 && ex?.load === 'bodyweight')) {
      if (best > hBest * 1.001) prs.push({ exerciseId: we.exerciseId, kind: 'e1rm', value: best, date: w.startedAt, workoutId: w.id });
      else if (top > hTop) prs.push({ exerciseId: we.exerciseId, kind: 'weight', value: top, date: w.startedAt, workoutId: w.id });
      else if (vol > hVol * 1.001) prs.push({ exerciseId: we.exerciseId, kind: 'volume', value: vol, date: w.startedAt, workoutId: w.id });
    } else if (ex?.load === 'bodyweight' && maxReps > hReps) {
      prs.push({ exerciseId: we.exerciseId, kind: 'reps', value: maxReps, date: w.startedAt, workoutId: w.id });
    }
  }
  return prs;
}

/** Hard sets per muscle (primary 1, secondary 0.5) since `since`. */
export function setsPerMuscle(workouts: Workout[], since: number): Record<Muscle, number> {
  const out = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<Muscle, number>;
  for (const w of finished(workouts)) {
    if (w.startedAt < since) continue;
    for (const we of w.exercises) {
      const ex = getExercise(we.exerciseId);
      if (!ex) continue;
      const n = we.sets.filter(isWorking).length;
      out[ex.muscle] += n;
      for (const s of ex.secondary) out[s] += n * 0.5;
    }
  }
  return out;
}

export function weeklyStreak(workouts: Workout[], now = Date.now()) {
  const weeks = new Set(finished(workouts).map((w) => startOfWeek(w.startedAt)));
  let streak = 0;
  let wk = startOfWeek(now);
  if (!weeks.has(wk)) wk -= 7 * 864e5; // current week not trained yet doesn't break the streak
  while (weeks.has(wk)) {
    streak++;
    wk -= 7 * 864e5;
  }
  return streak;
}

export function trainingDays(workouts: Workout[]) {
  return new Set(finished(workouts).map((w) => dayKey(w.startedAt)));
}

export function weeklyVolumeSeries(workouts: Workout[], weeks = 12, now = Date.now()) {
  const start = startOfWeek(now) - (weeks - 1) * 7 * 864e5;
  const buckets = Array.from({ length: weeks }, (_, i) => ({ week: start + i * 7 * 864e5, volume: 0, sessions: 0 }));
  for (const w of finished(workouts)) {
    const i = Math.floor((startOfWeek(w.startedAt) - start) / (7 * 864e5));
    if (i < 0 || i >= weeks) continue;
    buckets[i].volume += workoutVolume(w);
    buckets[i].sessions += 1;
  }
  return buckets;
}

export function workoutDuration(w: Workout) {
  return ((w.endedAt ?? Date.now()) - w.startedAt) / 1000;
}

/** Longest-allowed gap of rest days before a day streak breaks. */
export const STREAK_REST_DAYS = 2;

/**
 * Day streak: number of training days in the current chain, where up to
 * STREAK_REST_DAYS rest days in a row keep it alive. `alive` is false once the
 * chain is broken; `restLeft` is how many more rest days today allows.
 */
export function dayStreak(workouts: Workout[], now = Date.now()) {
  const days = trainingDays(workouts);
  const step = (ts: number, n: number) => {
    const d = new Date(ts);
    d.setDate(d.getDate() + n);
    return d.getTime();
  };
  let cursor = now;
  let gap = 0;
  // Leading rest days up to today.
  while (!days.has(dayKey(cursor)) && gap <= STREAK_REST_DAYS) {
    gap++;
    cursor = step(cursor, -1);
  }
  if (!days.has(dayKey(cursor))) return { days: 0, alive: false, restLeft: 0, trainedToday: false };
  const trainedToday = gap === 0;
  const restLeft = trainedToday ? STREAK_REST_DAYS : STREAK_REST_DAYS - gap + 1;
  let count = 0;
  let rest = 0;
  while (rest <= STREAK_REST_DAYS) {
    if (days.has(dayKey(cursor))) {
      count++;
      rest = 0;
    } else rest++;
    cursor = step(cursor, -1);
  }
  return { days: count, alive: true, restLeft: Math.max(0, restLeft), trainedToday };
}

/** Per-day state for the last `n` days ending today: trained, rest (within a live chain), or none. */
export function recentDays(workouts: Workout[], n = 7, now = Date.now()) {
  const days = trainingDays(workouts);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (n - 1 - i));
    return { ts: d.getTime(), key: dayKey(d.getTime()), trained: days.has(dayKey(d.getTime())) };
  });
}
