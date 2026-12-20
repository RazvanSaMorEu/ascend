/**
 * Ascend rank system: each muscle gets a rank from your best estimated 1RM on lifts that train it,
 * relative to bodyweight, sex and age. Thresholds are 1RM / bodyweight ratios for an adult male at
 * five levels (beginner, novice, intermediate, advanced, elite) on a reference lift per muscle.
 * Other lifts convert to the reference lift through a factor. Lifts without a known factor use an
 * equipment estimate and are flagged as estimated.
 */
import { getExercise } from './exercises';
import { e1rm, rirOf } from './math';
import type { Exercise, Muscle, Sex, Workout } from './types';
import { tr } from './i18n';
import { MUSCLES } from './types';

type Levels = [number, number, number, number, number];

export const REFERENCE: Record<Muscle, { lift: string; levels: Levels; upper: boolean }> = {
  chest: { lift: 'Barbell_Bench_Press_-_Medium_Grip', levels: [0.5, 0.75, 1.0, 1.5, 2.0], upper: true },
  back: { lift: 'Bent_Over_Barbell_Row', levels: [0.5, 0.75, 1.0, 1.4, 1.75], upper: true },
  shoulders: { lift: 'Standing_Military_Press', levels: [0.35, 0.55, 0.75, 1.0, 1.3], upper: true },
  biceps: { lift: 'Barbell_Curl', levels: [0.2, 0.4, 0.6, 0.85, 1.1], upper: true },
  triceps: { lift: 'Close-Grip_Barbell_Bench_Press', levels: [0.45, 0.65, 0.9, 1.3, 1.7], upper: true },
  forearms: { lift: 'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench', levels: [0.15, 0.3, 0.45, 0.65, 0.85], upper: true },
  quads: { lift: 'Barbell_Squat', levels: [0.75, 1.25, 1.5, 2.25, 2.75], upper: false },
  hamstrings: { lift: 'Romanian_Deadlift', levels: [0.6, 1.0, 1.4, 1.9, 2.4], upper: false },
  glutes: { lift: 'Barbell_Hip_Thrust', levels: [0.6, 1.0, 1.6, 2.3, 3.0], upper: false },
  calves: { lift: 'Standing_Calf_Raises', levels: [0.6, 1.0, 1.5, 2.0, 2.6], upper: false },
  core: { lift: 'Cable_Crunch', levels: [0.3, 0.5, 0.75, 1.0, 1.3], upper: false },
};

/**
 * Lift factors: (this lift's 1RM) / (reference lift's 1RM) for each muscle it ranks.
 * Dumbbell numbers are per dumbbell. Bodyweight lifts use bodyweight × share + added weight as load.
 */
export const FACTORS: Record<string, Partial<Record<Muscle, number>>> = {
  'Barbell_Bench_Press_-_Medium_Grip': { chest: 1, triceps: 1.1, shoulders: 1.35 },
  'Bench_Press_-_Powerlifting': { chest: 1.03, triceps: 1.13 },
  'Wide-Grip_Barbell_Bench_Press': { chest: 0.98 },
  'Barbell_Incline_Bench_Press_-_Medium_Grip': { chest: 0.82, shoulders: 1.1 },
  'Decline_Barbell_Bench_Press': { chest: 1.05 },
  Smith_Machine_Bench_Press: { chest: 1.0 },
  Smith_Machine_Incline_Bench_Press: { chest: 0.85 },
  Machine_Bench_Press: { chest: 1.0 },
  Leverage_Incline_Chest_Press: { chest: 0.9 },
  Dumbbell_Bench_Press: { chest: 0.4 },
  Incline_Dumbbell_Press: { chest: 0.35, shoulders: 0.47 },
  Dumbbell_Flyes: { chest: 0.2 },
  Butterfly: { chest: 0.75 },
  Flat_Bench_Cable_Flyes: { chest: 0.25 },
  'Dips_-_Chest_Version': { chest: 1.25, triceps: 1.15 },
  'Dips_-_Triceps_Version': { triceps: 1.15, chest: 1.2 },
  Parallel_Bar_Dip: { triceps: 1.15, chest: 1.2 },
  Pushups: { chest: 0.6 },

  Bent_Over_Barbell_Row: { back: 1 },
  'T-Bar_Row_with_Handle': { back: 1.0 },
  Seated_Cable_Rows: { back: 1.0 },
  'One-Arm_Dumbbell_Row': { back: 0.5 },
  'Bent_Over_Two-Dumbbell_Row': { back: 0.42 },
  Leverage_Iso_Row: { back: 1.0 },
  Leverage_High_Row: { back: 1.0 },
  'Wide-Grip_Lat_Pulldown': { back: 1.05 },
  'Close-Grip_Front_Lat_Pulldown': { back: 1.05 },
  'V-Bar_Pulldown': { back: 1.05 },
  Pullups: { back: 1.2, biceps: 2.4 },
  'Chin-Up': { back: 1.2, biceps: 2.2 },
  Weighted_Pull_Ups: { back: 1.2 },
  Barbell_Deadlift: { back: 1.75, hamstrings: 1.45, glutes: 1.15 },
  Sumo_Deadlift: { back: 1.75, glutes: 1.15, quads: 1.0 },
  Trap_Bar_Deadlift: { back: 1.8, quads: 1.2, glutes: 1.15 },
  Rack_Pulls: { back: 2.0 },
  Barbell_Shrug: { back: 2.0 },
  Dumbbell_Shrug: { back: 0.8 },

  Standing_Military_Press: { shoulders: 1 },
  Seated_Barbell_Military_Press: { shoulders: 1.05 },
  Barbell_Shoulder_Press: { shoulders: 1.05 },
  Dumbbell_Shoulder_Press: { shoulders: 0.4 },
  Machine_Shoulder_Military_Press: { shoulders: 1.1 },
  Leverage_Shoulder_Press: { shoulders: 1.1 },
  Smith_Machine_Overhead_Shoulder_Press: { shoulders: 1.05 },
  Side_Lateral_Raise: { shoulders: 0.15 },
  Cable_Seated_Lateral_Raise: { shoulders: 0.12 },
  Face_Pull: { shoulders: 0.45 },
  Reverse_Machine_Flyes: { shoulders: 0.6 },

  Barbell_Curl: { biceps: 1 },
  'EZ-Bar_Curl': { biceps: 1.0 },
  Preacher_Curl: { biceps: 0.85 },
  Dumbbell_Bicep_Curl: { biceps: 0.45 },
  Dumbbell_Alternate_Bicep_Curl: { biceps: 0.45 },
  Hammer_Curls: { biceps: 0.48, forearms: 1.0 },
  Incline_Dumbbell_Curl: { biceps: 0.38 },
  Machine_Bicep_Curl: { biceps: 0.9 },
  Machine_Preacher_Curls: { biceps: 0.85 },
  Cable_Preacher_Curl: { biceps: 0.8 },

  'Close-Grip_Barbell_Bench_Press': { triceps: 1, chest: 0.9 },
  'EZ-Bar_Skullcrusher': { triceps: 0.45 },
  Lying_Triceps_Press: { triceps: 0.45 },
  Triceps_Pushdown: { triceps: 0.55 },
  'Triceps_Pushdown_-_Rope_Attachment': { triceps: 0.5 },
  'Triceps_Pushdown_-_V-Bar_Attachment': { triceps: 0.55 },
  Cable_Rope_Overhead_Triceps_Extension: { triceps: 0.45 },
  Machine_Triceps_Extension: { triceps: 0.6 },

  'Palms-Up_Barbell_Wrist_Curl_Over_A_Bench': { forearms: 1 },
  'Seated_Palm-Up_Barbell_Wrist_Curl': { forearms: 1 },
  'Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench': { forearms: 0.45 },

  Barbell_Squat: { quads: 1, glutes: 1.1 },
  Barbell_Full_Squat: { quads: 1, glutes: 1.1 },
  Front_Barbell_Squat: { quads: 0.85 },
  Box_Squat: { quads: 0.95 },
  Smith_Machine_Squat: { quads: 1.05 },
  Hack_Squat: { quads: 1.2 },
  Leg_Press: { quads: 2.0 },
  Leg_Extensions: { quads: 0.55 },
  Goblet_Squat: { quads: 0.4 },
  Split_Squat_with_Dumbbells: { quads: 0.3, glutes: 0.25 },
  Dumbbell_Lunges: { quads: 0.3, glutes: 0.25 },
  Barbell_Lunge: { quads: 0.55, glutes: 0.5 },

  Romanian_Deadlift: { hamstrings: 1, glutes: 0.75 },
  'Stiff-Legged_Barbell_Deadlift': { hamstrings: 1.0 },
  'Stiff-Legged_Dumbbell_Deadlift': { hamstrings: 0.42 },
  Good_Morning: { hamstrings: 0.65 },
  Lying_Leg_Curls: { hamstrings: 0.5 },
  Seated_Leg_Curl: { hamstrings: 0.55 },
  Glute_Ham_Raise: { hamstrings: 0.9 },

  Barbell_Hip_Thrust: { glutes: 1 },
  Barbell_Glute_Bridge: { glutes: 0.9 },

  Standing_Calf_Raises: { calves: 1 },
  Seated_Calf_Raise: { calves: 0.65 },
  Calf_Press_On_The_Leg_Press_Machine: { calves: 1.2 },
  Smith_Machine_Calf_Raise: { calves: 1.0 },
  Standing_Barbell_Calf_Raise: { calves: 0.9 },

  Cable_Crunch: { core: 1 },
  Ab_Crunch_Machine: { core: 1.0 },
  Hanging_Leg_Raise: { core: 0.9 },
};

/** Share of bodyweight moved by bodyweight lifts. */
export const BODY_SHARE: Record<string, number> = {
  Pullups: 1, 'Chin-Up': 1, Weighted_Pull_Ups: 1, 'Dips_-_Chest_Version': 0.95, 'Dips_-_Triceps_Version': 0.95,
  Parallel_Bar_Dip: 0.95, Pushups: 0.65, Hanging_Leg_Raise: 0.35, Inverted_Row: 0.6, Glute_Ham_Raise: 0.55,
};

const EQUIP_FALLBACK: Record<string, number> = {
  barbell: 0.8, dumbbell: 0.33, machine: 0.9, cable: 0.65, kettlebell: 0.3, band: 0, bodyweight: 0, other: 0.6,
};

export const TIERS = ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant'] as const;
export type Tier = (typeof TIERS)[number];
export const TIER_COLOR: Record<Tier, string> = {
  Iron: '#8E8E93', Bronze: '#B0713E', Silver: '#9DA6B0', Gold: '#D4A017', Platinum: '#3AA8A0', Diamond: '#4F7CF7', Ascendant: '#AF52DE',
};
const DIV = ['III', 'II', 'I'];

export type Rank = {
  score: number; // 0..7+
  tier: Tier;
  division: string; // '' for Ascendant
  label: string;
  progress: number; // 0..1 within current division
  nextLabel: string | null;
};

export function rankFromScore(score: number): Rank {
  const s = Math.max(0, score);
  const t = Math.min(6, Math.floor(s));
  const tier = TIERS[t];
  if (t === 6) {
    return { score: s, tier, division: '', label: tr('Ascendant'), progress: Math.min(1, s - 6), nextLabel: null };
  }
  const frac = s - t;
  const d = Math.min(2, Math.floor(frac * 3));
  const progress = frac * 3 - d;
  const nextLabel = d < 2 ? `${tr(tier)} ${DIV[d + 1]}` : t + 1 === 6 ? tr('Ascendant') : `${tr(TIERS[t + 1])} III`;
  return { score: s, tier, division: DIV[d], label: `${tr(tier)} ${DIV[d]}`, progress, nextLabel };
}

export type Body = { sex: Sex; bodyweightKg: number; age: number };

function scaled(muscle: Muscle, body: Body): number[] {
  const ref = REFERENCE[muscle];
  const sexF = body.sex === 'female' ? (ref.upper ? 0.55 : 0.7) : 1;
  const ageF = body.age > 40 ? Math.max(0.6, 1 - 0.01 * (body.age - 40)) : body.age < 18 ? 0.85 : 1;
  return ref.levels.map((l) => l * body.bodyweightKg * sexF * ageF);
}

/** Continuous score: 0 → Iron start, 1 Bronze (beginner), 2 Silver (novice), 3 Gold (intermediate), 4 Platinum, 5 Diamond (advanced), 6 Ascendant (elite). */
export function scoreFor(refOneRm: number, muscle: Muscle, body: Body): number {
  const [beg, nov, int, adv, eli] = scaled(muscle, body);
  const anchors = [0, beg, nov, int, (int + adv) / 2, adv, eli];
  if (refOneRm <= 0) return 0;
  for (let i = 1; i < anchors.length; i++) {
    if (refOneRm < anchors[i]) return i - 1 + (refOneRm - anchors[i - 1]) / (anchors[i] - anchors[i - 1]);
  }
  return Math.min(7, 6 + (refOneRm - eli) / (eli * 0.2));
}

/** Reference-lift 1RM needed to reach a given score. */
export function oneRmForScore(score: number, muscle: Muscle, body: Body): number {
  const [beg, nov, int, adv, eli] = scaled(muscle, body);
  const anchors = [0, beg, nov, int, (int + adv) / 2, adv, eli];
  const i = Math.min(5, Math.floor(score));
  if (score >= 6) return eli * (1 + (score - 6) * 0.2);
  return anchors[i] + (anchors[i + 1] - anchors[i]) * (score - i);
}

/** Credit a lift gives to muscles other than its primary one. */
export const SECONDARY_CREDIT = 0.85;

export function factorFor(ex: Exercise, muscle: Muscle): { factor: number; estimated: boolean } | null {
  const known = FACTORS[ex.id]?.[muscle];
  if (known) return { factor: known, estimated: false };
  if (ex.muscle !== muscle) return null;
  if (ex.load !== 'weight' && !BODY_SHARE[ex.id]) return null;
  let f = EQUIP_FALLBACK[ex.equipment] ?? 0;
  if (!f) return null;
  if (ex.mechanic === 'isolation') f *= 0.6;
  return { factor: f, estimated: true };
}

export function setLoadKg(exerciseId: string, weightKg: number | undefined, bodyweightKg: number) {
  const share = BODY_SHARE[exerciseId];
  if (share) return bodyweightKg * share + (weightKg ?? 0);
  return weightKg ?? 0;
}

export type MuscleRank = Rank & {
  muscle: Muscle;
  bestLift?: { exerciseId: string; e1rmKg: number; refOneRmKg: number; estimated: boolean; date: number };
};

/** Best rank per muscle across all logged, completed working sets. */
export function computeRanks(workouts: Workout[], body: Body): Record<Muscle, MuscleRank> {
  const best: Partial<Record<Muscle, MuscleRank['bestLift']>> = {};
  for (const w of workouts) {
    if (w.deleted || !w.endedAt) continue;
    const bw = w.bodyweightKg ?? body.bodyweightKg;
    for (const we of w.exercises) {
      const ex = getExercise(we.exerciseId);
      if (!ex) continue;
      let top = 0;
      for (const s of we.sets) {
        if (!s.done || s.type === 'warmup' || !s.reps) continue;
        if (s.reps > 20) continue;
        const load = setLoadKg(ex.id, s.weightKg, bw);
        top = Math.max(top, e1rm(load, s.reps, rirOf(s)));
      }
      if (!top) continue;
      for (const m of [ex.muscle, ...ex.secondary, ...(Object.keys(FACTORS[ex.id] ?? {}) as Muscle[])]) {
        const f = factorFor(ex, m);
        if (!f) continue;
        // Secondary muscles get partial credit: a big bench shouldn't out-rank your actual pressing.
        const ref = (top / f.factor) * (m === ex.muscle ? 1 : SECONDARY_CREDIT);
        const cur = best[m];
        // Prefer known-factor lifts over estimates when close.
        const adj = f.estimated ? ref * 0.97 : ref;
        const curAdj = cur ? (cur.estimated ? cur.refOneRmKg * 0.97 : cur.refOneRmKg) : 0;
        if (adj > curAdj) best[m] = { exerciseId: ex.id, e1rmKg: top, refOneRmKg: ref, estimated: f.estimated, date: w.startedAt };
      }
    }
  }
  const out = {} as Record<Muscle, MuscleRank>;
  for (const m of MUSCLES) {
    const b = best[m];
    const score = b ? scoreFor(b.refOneRmKg, m, body) : 0;
    out[m] = { ...rankFromScore(score), muscle: m, bestLift: b };
  }
  return out;
}

const WEIGHT: Record<Muscle, number> = {
  chest: 1.2, back: 1.3, shoulders: 1, biceps: 0.6, triceps: 0.7, forearms: 0.3,
  quads: 1.3, hamstrings: 1, glutes: 1, calves: 0.4, core: 0.5,
};

export function overallRank(ranks: Record<Muscle, MuscleRank>): Rank {
  let sum = 0;
  let w = 0;
  for (const m of MUSCLES) {
    sum += ranks[m].score * WEIGHT[m];
    w += WEIGHT[m];
  }
  return rankFromScore(w ? sum / w : 0);
}
