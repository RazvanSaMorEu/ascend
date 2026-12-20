import { tr } from './i18n';
import { getExercise } from './exercises';
import { fromDisplay, rirOf, roundTo, toDisplay } from './math';
import type { ExerciseSession } from './stats';
import { isWorking } from './stats';
import type { Exercise, Units } from './types';

export type Suggestion = {
  kind: 'first' | 'increase' | 'hold' | 'reps' | 'deload' | 'plateau';
  weightKg?: number;
  reps?: number;
  durationSec?: number;
  sets: number;
  repMin: number;
  repMax: number;
  reason: string;
};

export function defaultRange(ex: Exercise | undefined, goal: string = 'muscle'): [number, number] {
  if (!ex) return [8, 12];
  if (ex.load === 'bodyweight') return [8, 15];
  if (ex.load === 'timed') return [30, 60];
  const big = ex.mechanic === 'compound' && (ex.equipment === 'barbell' || ex.equipment === 'machine');
  if (goal === 'strength') return big ? [4, 6] : [8, 12];
  return big ? [6, 10] : ex.mechanic === 'isolation' ? [10, 15] : [8, 12];
}

/** Smallest sensible jump, in kg. Respects the user's units so suggestions land on real plates. */
export function increment(ex: Exercise | undefined, units: Units, override?: number): number {
  if (override) return override;
  const lower = ex && ['quads', 'hamstrings', 'glutes'].includes(ex.muscle);
  const eq = ex?.equipment ?? 'other';
  if (units === 'lb') {
    const lb = eq === 'barbell' ? (lower ? 10 : 5) : 5;
    return fromDisplay(lb, 'lb');
  }
  if (eq === 'barbell') return lower ? 5 : 2.5;
  if (eq === 'dumbbell') return 2;
  if (eq === 'kettlebell') return 4;
  return 2.5;
}

export function snap(kg: number, ex: Exercise | undefined, units: Units) {
  const step = units === 'lb' ? (ex?.equipment === 'dumbbell' ? 5 : 2.5) : ex?.equipment === 'dumbbell' ? 1 : 1.25;
  return fromDisplay(roundTo(toDisplay(kg, units), step), units);
}

export function suggest(
  exerciseId: string,
  history: ExerciseSession[],
  opts: { units: Units; sets?: number; repMin?: number; repMax?: number; goal?: string; incrementKg?: number; deload?: boolean },
): Suggestion {
  const ex = getExercise(exerciseId);
  const [dMin, dMax] = defaultRange(ex, opts.goal);
  const repMin = opts.repMin ?? dMin;
  const repMax = opts.repMax ?? dMax;
  const sets = opts.sets ?? 3;
  const last = history[0];
  if (!last) {
    const msg = ex?.load === 'timed'
      ? tr('Hold for {a}–{b}s.', { a: repMin, b: repMax })
      : ex?.load === 'bodyweight'
        ? tr('Do as many clean reps as you can, up to {n}.', { n: repMax })
        : tr('Pick a weight you can lift {n} times with about 2 reps left.', { n: repMax });
    return { kind: 'first', sets, repMin, repMax, reason: tr('First time.') + ' ' + msg };
  }

  const work = last.sets.filter(isWorking);
  if (ex?.load === 'timed') {
    const best = Math.max(0, ...work.map((s) => s.durationSec ?? 0));
    const next = best >= repMax ? best + 10 : best + 5;
    return { kind: 'increase', durationSec: next, sets, repMin, repMax, reason: tr('Last best {a}s. Aim for {b}s.', { a: best, b: next }) };
  }

  if (ex?.load === 'bodyweight' && !work.some((s) => s.weightKg)) {
    const reps = work.map((s) => s.reps ?? 0);
    const min = Math.min(...reps);
    if (min >= repMax) {
      return { kind: 'increase', weightKg: fromDisplay(opts.units === 'kg' ? 2.5 : 5, opts.units), reps: repMin, sets, repMin, repMax, reason: tr('All sets hit {n}+. Add a little weight, or do a harder variation.', { n: repMax }) };
    }
    return { kind: 'reps', reps: Math.min(repMax, Math.max(...reps) + 1), sets, repMin, repMax, reason: tr('Beat last time: {r} reps.', { r: reps.join(', ') }) };
  }

  // Weighted
  const top = Math.max(0, ...work.map((s) => s.weightKg ?? 0));
  const atTop = work.filter((s) => (s.weightKg ?? 0) === top);
  const inc = increment(ex, opts.units, opts.incrementKg);
  const lastReps = atTop.map((s) => s.reps ?? 0);

  if (opts.deload) {
    return { kind: 'deload', weightKg: snap(top * 0.85, ex, opts.units), reps: repMin, sets: Math.max(2, sets - 1), repMin, repMax, reason: tr('Deload week: lighter weight, fewer sets. Recover, then push again.') };
  }

  // Plateau: best e1RM of the last 4 sessions is no better than 4 sessions ago.
  if (history.length >= 5) {
    const recent = Math.max(...history.slice(0, 4).map((h) => h.e1rm));
    if (recent <= history[4].e1rm * 1.005) {
      const failedTwice = history.slice(0, 2).every((h) => h.sets.filter(isWorking).some((s) => (s.reps ?? 0) < repMin));
      if (failedTwice) {
        return { kind: 'deload', weightKg: snap(top * 0.9, ex, opts.units), reps: repMax, sets, repMin, repMax, reason: tr('Stalled for 4 sessions. Drop 10% and build back up with more reps.') };
      }
    }
  }

  const effortOk = atTop.every((s) => {
    const r = rirOf(s);
    return r == null || r >= 1;
  });
  if (lastReps.length && Math.min(...lastReps) >= repMax && effortOk) {
    return { kind: 'increase', weightKg: snap(top + inc, ex, opts.units), reps: repMin, sets, repMin, repMax, reason: tr('Hit {n} reps on every set. Go up.', { n: repMax }) };
  }
  if (lastReps.length && Math.min(...lastReps) >= repMax && !effortOk) {
    return { kind: 'hold', weightKg: top, reps: repMax, sets, repMin, repMax, reason: tr('Hit {n}, but it was near failure. Same weight, make it smoother.', { n: repMax }) };
  }
  if (lastReps.some((r) => r < repMin)) {
    return { kind: 'hold', weightKg: top, reps: repMin, sets, repMin, repMax, reason: tr('Missed {n} reps last time. Same weight, get every set to {n}+.', { n: repMin }) };
  }
  const target = Math.min(repMax, Math.max(...lastReps) + 1);
  return { kind: 'reps', weightKg: top, reps: target, sets, repMin, repMax, reason: tr('Same weight, one more rep: aim for {n}.', { n: target }) };
}
