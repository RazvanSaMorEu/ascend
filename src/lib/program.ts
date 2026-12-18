import { getExercise } from './exercises';
import { uid } from './math';
import type { EquipmentAccess, Injury, Muscle, Program, ProgramDay, ProgramInputs, ProgramSlot } from './types';

type Pattern =
  | 'squat' | 'hinge' | 'h_press' | 'incline_press' | 'v_press' | 'h_pull' | 'v_pull' | 'lateral' | 'rear_delt'
  | 'biceps' | 'triceps' | 'quad_iso' | 'ham_iso' | 'glute' | 'calves' | 'core' | 'chest_iso';

export const PATTERN_LABEL: Record<Pattern, string> = {
  squat: 'Squat', hinge: 'Hinge', h_press: 'Horizontal press', incline_press: 'Incline press', v_press: 'Overhead press',
  h_pull: 'Row', v_pull: 'Vertical pull', lateral: 'Side delts', rear_delt: 'Rear delts', biceps: 'Biceps', triceps: 'Triceps',
  quad_iso: 'Quads', ham_iso: 'Hamstrings', glute: 'Glutes', calves: 'Calves', core: 'Core', chest_iso: 'Chest fly',
};

const PATTERN_MUSCLE: Record<Pattern, Muscle> = {
  squat: 'quads', hinge: 'hamstrings', h_press: 'chest', incline_press: 'chest', v_press: 'shoulders', h_pull: 'back',
  v_pull: 'back', lateral: 'shoulders', rear_delt: 'shoulders', biceps: 'biceps', triceps: 'triceps', quad_iso: 'quads',
  ham_iso: 'hamstrings', glute: 'glutes', calves: 'calves', core: 'core', chest_iso: 'chest',
};

const FOCUS_PATTERN: Record<Muscle, Pattern> = {
  chest: 'chest_iso', back: 'v_pull', shoulders: 'lateral', biceps: 'biceps', triceps: 'triceps', forearms: 'biceps',
  quads: 'quad_iso', hamstrings: 'ham_iso', glutes: 'glute', calves: 'calves', core: 'core',
};

const CANDIDATES: Record<Pattern, Record<EquipmentAccess, string[]>> = {
  squat: {
    full_gym: ['Barbell_Squat', 'Hack_Squat', 'Leg_Press', 'Smith_Machine_Squat', 'Goblet_Squat'],
    dumbbells: ['Dumbbell_Squat', 'Split_Squat_with_Dumbbells', 'Dumbbell_Lunges'],
    home: ['Bodyweight_Squat', 'Bodyweight_Walking_Lunge'],
  },
  hinge: {
    full_gym: ['Romanian_Deadlift', 'Barbell_Deadlift', 'Barbell_Hip_Thrust', 'Lying_Leg_Curls'],
    dumbbells: ['Stiff-Legged_Dumbbell_Deadlift', 'Single_Leg_Glute_Bridge'],
    home: ['Single_Leg_Glute_Bridge', 'Natural_Glute_Ham_Raise'],
  },
  h_press: {
    full_gym: ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Machine_Bench_Press', 'Dumbbell_Bench_Press_with_Neutral_Grip'],
    dumbbells: ['Dumbbell_Bench_Press', 'Dumbbell_Bench_Press_with_Neutral_Grip'],
    home: ['Pushups', 'Push-Up_Wide'],
  },
  incline_press: {
    full_gym: ['Incline_Dumbbell_Press', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Leverage_Incline_Chest_Press'],
    dumbbells: ['Incline_Dumbbell_Press', 'Hammer_Grip_Incline_DB_Bench_Press'],
    home: ['Push-Ups_With_Feet_Elevated'],
  },
  v_press: {
    full_gym: ['Standing_Military_Press', 'Dumbbell_Shoulder_Press', 'Machine_Shoulder_Military_Press'],
    dumbbells: ['Dumbbell_Shoulder_Press'],
    home: ['Push-Ups_With_Feet_Elevated'],
  },
  h_pull: {
    full_gym: ['Bent_Over_Barbell_Row', 'Seated_Cable_Rows', 'T-Bar_Row_with_Handle', 'One-Arm_Dumbbell_Row', 'Leverage_Iso_Row'],
    dumbbells: ['One-Arm_Dumbbell_Row', 'Dumbbell_Incline_Row'],
    home: ['Inverted_Row'],
  },
  v_pull: {
    full_gym: ['Wide-Grip_Lat_Pulldown', 'Pullups', 'Close-Grip_Front_Lat_Pulldown', 'Chin-Up'],
    dumbbells: ['Pullups', 'Bent-Arm_Dumbbell_Pullover'],
    home: ['Pullups', 'Chin-Up'],
  },
  lateral: {
    full_gym: ['Side_Lateral_Raise', 'Cable_Seated_Lateral_Raise'],
    dumbbells: ['Side_Lateral_Raise', 'Seated_Side_Lateral_Raise'],
    home: ['Lateral_Raise_-_With_Bands'],
  },
  rear_delt: {
    full_gym: ['Face_Pull', 'Reverse_Machine_Flyes', 'Reverse_Flyes'],
    dumbbells: ['Reverse_Flyes'],
    home: ['Band_Pull_Apart'],
  },
  biceps: {
    full_gym: ['Barbell_Curl', 'Hammer_Curls', 'Incline_Dumbbell_Curl', 'Cable_Preacher_Curl'],
    dumbbells: ['Dumbbell_Bicep_Curl', 'Hammer_Curls', 'Incline_Dumbbell_Curl'],
    home: ['Chin-Up'],
  },
  triceps: {
    full_gym: ['Triceps_Pushdown_-_Rope_Attachment', 'EZ-Bar_Skullcrusher', 'Cable_Rope_Overhead_Triceps_Extension'],
    dumbbells: ['Standing_Dumbbell_Triceps_Extension', 'Tricep_Dumbbell_Kickback'],
    home: ['Push-Ups_-_Close_Triceps_Position', 'Bench_Dips'],
  },
  quad_iso: {
    full_gym: ['Leg_Extensions', 'Leg_Press'],
    dumbbells: ['Split_Squat_with_Dumbbells'],
    home: ['Bodyweight_Walking_Lunge'],
  },
  ham_iso: {
    full_gym: ['Lying_Leg_Curls', 'Seated_Leg_Curl'],
    dumbbells: ['Stiff-Legged_Dumbbell_Deadlift'],
    home: ['Natural_Glute_Ham_Raise'],
  },
  glute: {
    full_gym: ['Barbell_Hip_Thrust', 'Barbell_Glute_Bridge'],
    dumbbells: ['Single_Leg_Glute_Bridge'],
    home: ['Single_Leg_Glute_Bridge'],
  },
  calves: {
    full_gym: ['Standing_Calf_Raises', 'Seated_Calf_Raise'],
    dumbbells: ['Standing_Dumbbell_Calf_Raise'],
    home: ['Calf_Raises_-_With_Bands'],
  },
  core: {
    full_gym: ['Cable_Crunch', 'Hanging_Leg_Raise', 'Plank'],
    dumbbells: ['Plank', 'Hanging_Leg_Raise'],
    home: ['Plank', 'Crunches'],
  },
  chest_iso: {
    full_gym: ['Butterfly', 'Flat_Bench_Cable_Flyes', 'Dumbbell_Flyes'],
    dumbbells: ['Dumbbell_Flyes'],
    home: ['Pushups'],
  },
};

const AVOID: Record<Injury, string[]> = {
  shoulder: ['Standing_Military_Press', 'Barbell_Bench_Press_-_Medium_Grip', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Dumbbell_Shoulder_Press', 'Machine_Shoulder_Military_Press', 'Bench_Dips', 'Push-Ups_With_Feet_Elevated', 'Pullups', 'Dumbbell_Flyes'],
  elbow: ['EZ-Bar_Skullcrusher', 'Barbell_Curl', 'Bench_Dips', 'Standing_Dumbbell_Triceps_Extension', 'Cable_Rope_Overhead_Triceps_Extension'],
  wrist: ['Barbell_Curl', 'Pushups', 'Push-Up_Wide', 'Push-Ups_-_Close_Triceps_Position', 'Barbell_Bench_Press_-_Medium_Grip'],
  lower_back: ['Barbell_Deadlift', 'Bent_Over_Barbell_Row', 'Barbell_Squat', 'Romanian_Deadlift', 'T-Bar_Row_with_Handle', 'Stiff-Legged_Dumbbell_Deadlift', 'Standing_Military_Press'],
  knee: ['Barbell_Squat', 'Bodyweight_Walking_Lunge', 'Split_Squat_with_Dumbbells', 'Dumbbell_Lunges', 'Leg_Extensions', 'Hack_Squat', 'Goblet_Squat', 'Dumbbell_Squat'],
  hip: ['Barbell_Squat', 'Barbell_Deadlift', 'Bodyweight_Walking_Lunge', 'Dumbbell_Lunges', 'Split_Squat_with_Dumbbells'],
};

type T = [Pattern, 1 | 2 | 3, number?]; // pattern, tier, candidate offset
const DAYS: Record<string, { name: string; focus: string; slots: T[] }> = {
  fbA: { name: 'Full Body A', focus: 'Squat · Bench · Row', slots: [['squat', 1], ['h_press', 1], ['h_pull', 2], ['hinge', 2], ['lateral', 3], ['biceps', 3], ['triceps', 3], ['core', 3]] },
  fbB: { name: 'Full Body B', focus: 'Hinge · Incline · Pull-down', slots: [['hinge', 1], ['incline_press', 1], ['v_pull', 2], ['quad_iso', 2], ['rear_delt', 3], ['triceps', 3, 1], ['calves', 3], ['core', 3, 1]] },
  fbC: { name: 'Full Body C', focus: 'Press · Squat · Row', slots: [['v_press', 1], ['squat', 2, 1], ['h_pull', 2, 1], ['ham_iso', 2], ['lateral', 3], ['biceps', 3, 1], ['chest_iso', 3], ['core', 3, 2]] },
  upA: { name: 'Upper A', focus: 'Bench · Row', slots: [['h_press', 1], ['h_pull', 1], ['v_press', 2], ['v_pull', 2], ['lateral', 3], ['biceps', 3], ['triceps', 3], ['rear_delt', 3]] },
  upB: { name: 'Upper B', focus: 'Incline · Pull-down', slots: [['incline_press', 1], ['v_pull', 1, 1], ['h_pull', 2, 1], ['chest_iso', 3], ['lateral', 3, 1], ['triceps', 3, 1], ['biceps', 3, 1], ['rear_delt', 3, 1]] },
  loA: { name: 'Lower A', focus: 'Squat focus', slots: [['squat', 1], ['hinge', 2], ['quad_iso', 3], ['ham_iso', 3], ['calves', 3], ['core', 3], ['glute', 3]] },
  loB: { name: 'Lower B', focus: 'Hinge focus', slots: [['hinge', 1, 1], ['squat', 2, 2], ['glute', 2], ['ham_iso', 3, 1], ['calves', 3, 1], ['core', 3, 1], ['quad_iso', 3]] },
  push: { name: 'Push', focus: 'Chest · Shoulders · Triceps', slots: [['h_press', 1], ['incline_press', 2], ['v_press', 2], ['lateral', 3], ['triceps', 3], ['chest_iso', 3], ['triceps', 3, 1]] },
  pull: { name: 'Pull', focus: 'Back · Biceps', slots: [['v_pull', 1], ['h_pull', 1], ['h_pull', 2, 1], ['rear_delt', 3], ['biceps', 3], ['biceps', 3, 1], ['core', 3]] },
  legs: { name: 'Legs', focus: 'Quads · Hamstrings · Glutes', slots: [['squat', 1], ['hinge', 2], ['quad_iso', 3], ['ham_iso', 3], ['glute', 3], ['calves', 3], ['core', 3, 1]] },
};

function splitFor(days: number, experience: string): { split: string; days: string[] } {
  switch (Math.max(2, Math.min(6, days))) {
    case 2: return { split: 'Full body', days: ['fbA', 'fbB'] };
    case 3: return { split: 'Full body', days: ['fbA', 'fbB', 'fbC'] };
    case 4: return { split: 'Upper / Lower', days: ['upA', 'loA', 'upB', 'loB'] };
    case 5: return experience === 'new'
      ? { split: 'Upper / Lower + Full body', days: ['upA', 'loA', 'fbC', 'upB', 'loB'] }
      : { split: 'Push / Pull / Legs + Upper / Lower', days: ['push', 'pull', 'legs', 'upA', 'loB'] };
    default: return { split: 'Push / Pull / Legs ×2', days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] };
  }
}

const SLOTS_FOR_MINUTES: Record<number, number> = { 30: 4, 45: 5, 60: 6, 90: 8 };

function pick(pattern: Pattern, offset: number, inputs: ProgramInputs): string | null {
  const banned = new Set(inputs.injuries.flatMap((i) => AVOID[i]));
  const list = CANDIDATES[pattern][inputs.equipment].filter((id) => !banned.has(id) && getExercise(id));
  if (!list.length) return null;
  return list[offset % list.length];
}

function dose(tier: 1 | 2 | 3, inputs: ProgramInputs, exerciseId: string) {
  const ex = getExercise(exerciseId);
  if (ex?.load === 'timed') return { sets: 3, repMin: 30, repMax: 60, restSec: 60 };
  if (ex?.load === 'bodyweight' && tier !== 3) return { sets: 3, repMin: 6, repMax: 12, restSec: 120 };
  const isNew = inputs.experience === 'new';
  if (tier === 1) {
    if (inputs.goal === 'strength') return { sets: isNew ? 3 : 4, repMin: 4, repMax: 6, restSec: 180 };
    return { sets: 3, repMin: 6, repMax: 10, restSec: 150 };
  }
  if (tier === 2) return { sets: 3, repMin: 8, repMax: 12, restSec: 120 };
  return { sets: inputs.experience === '3y_plus' ? 3 : 2, repMin: 10, repMax: 15, restSec: 75 };
}

export function generateProgram(inputs: ProgramInputs): Program {
  const { split, days } = splitFor(inputs.daysPerWeek, inputs.experience);
  const maxSlots = SLOTS_FOR_MINUTES[inputs.minutes] ?? 6;
  const focus = new Set(inputs.focus);
  const programDays: ProgramDay[] = days.map((key, dayIdx) => {
    const tpl = DAYS[key];
    const repeat = days.slice(0, dayIdx).filter((k) => k === key).length; // PPL×2 second pass gets variations
    const slots: ProgramSlot[] = [];
    const used = new Set<string>();
    for (const [pattern, tier, off = 0] of tpl.slots) {
      if (slots.length >= maxSlots) break;
      let id = pick(pattern, off + repeat, inputs);
      if (id && used.has(id)) id = pick(pattern, off + repeat + 1, inputs);
      if (!id || used.has(id)) continue;
      used.add(id);
      const d = dose(tier, inputs, id);
      const extra = focus.has(PATTERN_MUSCLE[pattern]) ? 1 : 0;
      slots.push({ id: uid(), pattern, exerciseId: id, tier, ...d, sets: d.sets + extra });
    }
    // Weak-point focus: add one isolation slot for a focus muscle the day doesn't cover yet, when time allows.
    if (inputs.minutes >= 45) {
      for (const m of inputs.focus) {
        if (slots.length >= maxSlots + 1) break;
        const covered = slots.some((s) => PATTERN_MUSCLE[s.pattern as Pattern] === m);
        const dayTrains = tpl.slots.some(([p]) => PATTERN_MUSCLE[p] === m || (m === 'glutes' && (p === 'squat' || p === 'hinge')));
        if (covered || !dayTrains) continue;
        const p = FOCUS_PATTERN[m];
        const id = pick(p, 1, inputs);
        if (!id || used.has(id)) continue;
        used.add(id);
        slots.push({ id: uid(), pattern: p, exerciseId: id, tier: 3, ...dose(3, inputs, id), sets: 3 });
      }
    }
    return { id: uid(), name: repeat ? `${tpl.name} 2` : tpl.name, focus: tpl.focus, slots };
  });
  const now = Date.now();
  return {
    id: uid(),
    name: `${inputs.daysPerWeek}-day ${split}`,
    split,
    inputs,
    days: programDays,
    nextDayIndex: 0,
    createdAt: now,
    weekStartedAt: now,
    weeksCompleted: 0,
    deloadWeek: false,
  };
}

export function alternativesFor(pattern: string, inputs: ProgramInputs): string[] {
  const p = pattern as Pattern;
  if (!CANDIDATES[p]) return [];
  const banned = new Set(inputs.injuries.flatMap((i) => AVOID[i]));
  const all = new Set([...CANDIDATES[p][inputs.equipment], ...CANDIDATES[p].full_gym, ...CANDIDATES[p].dumbbells]);
  return [...all].filter((id) => !banned.has(id) && getExercise(id));
}

/** Advance after finishing a program day. Every 6th week is a deload. */
export function advanceProgram(p: Program): Program {
  const next = p.nextDayIndex + 1;
  if (next < p.days.length) return { ...p, nextDayIndex: next };
  const weeksCompleted = p.weeksCompleted + 1;
  return { ...p, nextDayIndex: 0, weeksCompleted, weekStartedAt: Date.now(), deloadWeek: weeksCompleted % 6 === 5 };
}

export function allCandidateIds(): string[] {
  return Object.values(CANDIDATES).flatMap((r) => Object.values(r).flat());
}
