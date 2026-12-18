import { getExercise } from './exercises';
import { type Gear, favourRank, fitsGear, gearFromAccess } from './gear';
import { uid } from './math';
import type { Injury, Muscle, Program, ProgramDay, ProgramInputs, ProgramSlot } from './types';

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

/**
 * Every exercise that can fill a pattern, best stimulus first. Gear filters it,
 * injuries and "never" picks remove from it, favourites and the favour setting reorder it.
 */
const POOL: Record<Pattern, string[]> = {
  squat: ['Barbell_Squat', 'Hack_Squat', 'Leg_Press', 'Smith_Machine_Squat', 'Front_Barbell_Squat', 'Goblet_Squat', 'Dumbbell_Squat', 'Split_Squat_with_Dumbbells', 'Narrow_Stance_Hack_Squats', 'Lying_Machine_Squat', 'Smith_Single-Leg_Split_Squat', 'Cable_Deadlifts', 'Dumbbell_Lunges', 'Bodyweight_Squat', 'Bodyweight_Walking_Lunge'],
  hinge: ['Romanian_Deadlift', 'Barbell_Deadlift', 'Trap_Bar_Deadlift', 'Smith_Machine_Stiff-Legged_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Pull_Through', 'Good_Morning', 'Hyperextensions_Back_Extensions', 'Glute_Ham_Raise', 'One-Arm_Kettlebell_Swings', 'Kettlebell_One-Legged_Deadlift', 'Band_Good_Morning', 'Single_Leg_Glute_Bridge', 'Natural_Glute_Ham_Raise'],
  h_press: ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Machine_Bench_Press', 'Leverage_Chest_Press', 'Smith_Machine_Bench_Press', 'Cable_Chest_Press', 'Dumbbell_Bench_Press_with_Neutral_Grip', 'Standing_Cable_Chest_Press', 'Dips_-_Chest_Version', 'Pushups', 'Push-Up_Wide'],
  incline_press: ['Incline_Dumbbell_Press', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Leverage_Incline_Chest_Press', 'Smith_Machine_Incline_Bench_Press', 'Incline_Cable_Chest_Press', 'Hammer_Grip_Incline_DB_Bench_Press', 'Push-Ups_With_Feet_Elevated'],
  v_press: ['Standing_Military_Press', 'Dumbbell_Shoulder_Press', 'Machine_Shoulder_Military_Press', 'Leverage_Shoulder_Press', 'Smith_Machine_Overhead_Shoulder_Press', 'Seated_Cable_Shoulder_Press', 'Arnold_Dumbbell_Press', 'Cable_Shoulder_Press', 'Two-Arm_Kettlebell_Military_Press', 'Handstand_Push-Ups'],
  h_pull: ['Bent_Over_Barbell_Row', 'Seated_Cable_Rows', 'T-Bar_Row_with_Handle', 'One-Arm_Dumbbell_Row', 'Leverage_Iso_Row', 'Lying_T-Bar_Row', 'Seated_One-arm_Cable_Pulley_Rows', 'Smith_Machine_Bent_Over_Row', 'Elevated_Cable_Rows', 'Dumbbell_Incline_Row', 'One-Arm_Kettlebell_Row', 'Inverted_Row'],
  v_pull: ['Wide-Grip_Lat_Pulldown', 'Pullups', 'Close-Grip_Front_Lat_Pulldown', 'Chin-Up', 'V-Bar_Pulldown', 'Underhand_Cable_Pulldowns', 'Leverage_High_Row', 'One_Arm_Lat_Pulldown', 'Straight-Arm_Pulldown', 'Band_Assisted_Pull-Up', 'Bent-Arm_Dumbbell_Pullover'],
  lateral: ['Side_Lateral_Raise', 'Cable_Seated_Lateral_Raise', 'Standing_Low-Pulley_Deltoid_Raise', 'Seated_Side_Lateral_Raise', 'Lateral_Raise_-_With_Bands'],
  rear_delt: ['Face_Pull', 'Reverse_Machine_Flyes', 'Cable_Rear_Delt_Fly', 'Reverse_Flyes', 'Cable_Rope_Rear-Delt_Rows', 'Band_Pull_Apart'],
  biceps: ['Barbell_Curl', 'Hammer_Curls', 'Incline_Dumbbell_Curl', 'Cable_Preacher_Curl', 'Machine_Preacher_Curls', 'Standing_Biceps_Cable_Curl', 'Machine_Bicep_Curl', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Dumbbell_Bicep_Curl', 'EZ-Bar_Curl', 'Preacher_Curl', 'Overhead_Cable_Curl', 'Chin-Up'],
  triceps: ['Triceps_Pushdown_-_Rope_Attachment', 'EZ-Bar_Skullcrusher', 'Cable_Rope_Overhead_Triceps_Extension', 'Machine_Triceps_Extension', 'Triceps_Pushdown_-_V-Bar_Attachment', 'Dip_Machine', 'Standing_Dumbbell_Triceps_Extension', 'Tricep_Dumbbell_Kickback', 'Close-Grip_Barbell_Bench_Press', 'Dips_-_Triceps_Version', 'Push-Ups_-_Close_Triceps_Position', 'Bench_Dips'],
  quad_iso: ['Leg_Extensions', 'Single-Leg_Leg_Extension', 'Leg_Press', 'Narrow_Stance_Leg_Press', 'Split_Squat_with_Dumbbells', 'Bodyweight_Walking_Lunge'],
  ham_iso: ['Lying_Leg_Curls', 'Seated_Leg_Curl', 'Standing_Leg_Curl', 'Glute_Ham_Raise', 'Stiff-Legged_Dumbbell_Deadlift', 'Seated_Band_Hamstring_Curl', 'Ball_Leg_Curl', 'Natural_Glute_Ham_Raise'],
  glute: ['Barbell_Hip_Thrust', 'Barbell_Glute_Bridge', 'Thigh_Abductor', 'One-Legged_Cable_Kickback', 'Pull_Through', 'Single_Leg_Glute_Bridge'],
  calves: ['Standing_Calf_Raises', 'Seated_Calf_Raise', 'Calf_Press_On_The_Leg_Press_Machine', 'Smith_Machine_Calf_Raise', 'Standing_Dumbbell_Calf_Raise', 'Calf_Raises_-_With_Bands'],
  core: ['Cable_Crunch', 'Hanging_Leg_Raise', 'Plank', 'Ab_Crunch_Machine', 'Pallof_Press', 'Ab_Roller', 'Crunches'],
  chest_iso: ['Butterfly', 'Cable_Crossover', 'Flat_Bench_Cable_Flyes', 'Dumbbell_Flyes', 'Low_Cable_Crossover', 'Incline_Cable_Flye', 'Pushups'],
};

/** When gear rules out a whole pattern, the closest pattern that trains the same muscles. */
const FALLBACK: Partial<Record<Pattern, Pattern[]>> = {
  squat: ['quad_iso'], quad_iso: ['squat'], hinge: ['ham_iso', 'glute'], ham_iso: ['hinge'], glute: ['hinge'],
  h_press: ['incline_press', 'chest_iso'], incline_press: ['h_press', 'chest_iso'], chest_iso: ['h_press'],
  v_press: ['lateral'], lateral: ['v_press'], rear_delt: ['h_pull'], h_pull: ['v_pull'], v_pull: ['h_pull'],
};

const AVOID: Record<Injury, string[]> = {
  shoulder: ['Standing_Military_Press', 'Barbell_Bench_Press_-_Medium_Grip', 'Barbell_Incline_Bench_Press_-_Medium_Grip', 'Dumbbell_Shoulder_Press', 'Machine_Shoulder_Military_Press', 'Bench_Dips', 'Push-Ups_With_Feet_Elevated', 'Pullups', 'Dumbbell_Flyes', 'Smith_Machine_Overhead_Shoulder_Press', 'Leverage_Shoulder_Press', 'Seated_Cable_Shoulder_Press', 'Cable_Shoulder_Press', 'Arnold_Dumbbell_Press', 'Two-Arm_Kettlebell_Military_Press', 'Handstand_Push-Ups', 'Dips_-_Chest_Version', 'Dips_-_Triceps_Version', 'Dip_Machine', 'Smith_Machine_Bench_Press', 'Smith_Machine_Incline_Bench_Press'],
  elbow: ['EZ-Bar_Skullcrusher', 'Barbell_Curl', 'Bench_Dips', 'Standing_Dumbbell_Triceps_Extension', 'Cable_Rope_Overhead_Triceps_Extension', 'Preacher_Curl', 'Dips_-_Triceps_Version', 'Close-Grip_Barbell_Bench_Press'],
  wrist: ['Barbell_Curl', 'Pushups', 'Push-Up_Wide', 'Push-Ups_-_Close_Triceps_Position', 'Barbell_Bench_Press_-_Medium_Grip', 'Handstand_Push-Ups', 'Push-Ups_With_Feet_Elevated', 'EZ-Bar_Curl', 'Front_Barbell_Squat'],
  lower_back: ['Barbell_Deadlift', 'Bent_Over_Barbell_Row', 'Barbell_Squat', 'Romanian_Deadlift', 'T-Bar_Row_with_Handle', 'Stiff-Legged_Dumbbell_Deadlift', 'Standing_Military_Press', 'Good_Morning', 'Trap_Bar_Deadlift', 'Smith_Machine_Bent_Over_Row', 'Smith_Machine_Stiff-Legged_Deadlift', 'Front_Barbell_Squat', 'One-Arm_Kettlebell_Swings', 'Band_Good_Morning', 'Cable_Deadlifts', 'Hyperextensions_Back_Extensions'],
  knee: ['Barbell_Squat', 'Bodyweight_Walking_Lunge', 'Split_Squat_with_Dumbbells', 'Dumbbell_Lunges', 'Leg_Extensions', 'Hack_Squat', 'Goblet_Squat', 'Dumbbell_Squat', 'Front_Barbell_Squat', 'Narrow_Stance_Hack_Squats', 'Single-Leg_Leg_Extension', 'Smith_Machine_Squat', 'Smith_Single-Leg_Split_Squat', 'Lying_Machine_Squat'],
  hip: ['Barbell_Squat', 'Barbell_Deadlift', 'Bodyweight_Walking_Lunge', 'Dumbbell_Lunges', 'Split_Squat_with_Dumbbells', 'Trap_Bar_Deadlift', 'Front_Barbell_Squat', 'Good_Morning', 'Smith_Single-Leg_Split_Squat'],
};

type T = [Pattern, 1 | 2 | 3, number?]; // pattern, tier, candidate offset
const DAYS: Record<string, { name: string; focus: string; slots: T[] }> = {
  fbA: { name: 'Full Body A', focus: 'Squat · Bench · Row', slots: [['squat', 1], ['h_press', 1], ['h_pull', 2], ['hinge', 2], ['lateral', 3], ['biceps', 3], ['triceps', 3], ['core', 3]] },
  fbB: { name: 'Full Body B', focus: 'Hinge · Incline · Pull-down', slots: [['hinge', 1], ['incline_press', 1], ['v_pull', 2], ['quad_iso', 2], ['rear_delt', 3], ['triceps', 3, 1], ['calves', 3], ['core', 3, 1]] },
  fbC: { name: 'Full Body C', focus: 'Press · Squat · Row', slots: [['v_press', 1], ['squat', 2, 1], ['h_pull', 2, 1], ['ham_iso', 2], ['lateral', 3], ['biceps', 3, 1], ['chest_iso', 3], ['core', 3, 2]] },
  upA: { name: 'Upper A', focus: 'Bench · Row', slots: [['h_press', 1], ['h_pull', 1], ['v_press', 2], ['v_pull', 2], ['lateral', 3], ['biceps', 3], ['triceps', 3], ['rear_delt', 3]] },
  upB: { name: 'Upper B', focus: 'Incline · Pull-down', slots: [['incline_press', 1], ['v_pull', 1, 1], ['h_pull', 2, 1], ['chest_iso', 3], ['lateral', 3, 1], ['triceps', 3, 1], ['biceps', 3, 1], ['rear_delt', 3, 1]] },
  loA: { name: 'Lower A', focus: 'Squat focus', slots: [['squat', 1], ['hinge', 2], ['quad_iso', 3], ['ham_iso', 3], ['calves', 3], ['core', 3], ['glute', 3]] },
  loB: { name: 'Lower B', focus: 'Hinge focus', slots: [['hinge', 1, 1], ['squat', 2, 1], ['glute', 2], ['ham_iso', 3, 1], ['calves', 3, 1], ['core', 3, 1], ['quad_iso', 3]] },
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

export type PickPrefs = { avoid?: string[]; favourites?: string[] };

function gearOfInputs(inputs: ProgramInputs): Gear[] {
  return inputs.gear?.length ? inputs.gear : gearFromAccess(inputs.equipment);
}

/** The ranked list a pattern draws from for these inputs. */
function ranked(pattern: Pattern, inputs: ProgramInputs, prefs: PickPrefs = {}): string[] {
  const banned = new Set([...inputs.injuries.flatMap((i) => AVOID[i]), ...(prefs.avoid ?? [])]);
  const gear = gearOfInputs(inputs);
  const fav = new Set(prefs.favourites ?? []);
  const favour = inputs.favour ?? 'none';
  const list = POOL[pattern]
    .map((id, i) => ({ id, i, ex: getExercise(id) }))
    .filter((x) => x.ex && !banned.has(x.id) && fitsGear(x.ex, gear));
  return list
    .sort((a, b) => (fav.has(b.id) ? 1 : 0) - (fav.has(a.id) ? 1 : 0) || favourRank(a.ex!, favour) - favourRank(b.ex!, favour) || a.i - b.i)
    .map((x) => x.id);
}

/** `top` caps the rotation so variety never reaches for a weak option: main lifts rotate between the best 2. */
function pick(pattern: Pattern, offset: number, inputs: ProgramInputs, prefs?: PickPrefs, used?: Set<string>, top = 3): { id: string; pattern: Pattern } | null {
  for (const p of [pattern, ...(FALLBACK[pattern] ?? [])]) {
    const list = ranked(p, inputs, prefs).filter((id) => !used?.has(id));
    if (list.length) return { id: list[offset % Math.min(list.length, top)], pattern: p };
  }
  return null;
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

export function generateProgram(inputs: ProgramInputs, prefs: PickPrefs = {}): Program {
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
      // Accessories may switch to a sibling pattern; main lifts only when gear leaves no choice.
      const got = pick(pattern, off + repeat, inputs, prefs, used, tier === 3 ? 3 : 2);
      if (!got) continue;
      if (got.pattern !== pattern && tier === 3) continue;
      used.add(got.id);
      const d = dose(tier, inputs, got.id);
      const extra = focus.has(PATTERN_MUSCLE[got.pattern]) ? 1 : 0;
      slots.push({ id: uid(), pattern: got.pattern, exerciseId: got.id, tier, ...d, sets: d.sets + extra });
    }
    // Weak-point focus: add one isolation slot for a focus muscle the day doesn't cover yet, when time allows.
    if (inputs.minutes >= 45) {
      for (const m of inputs.focus) {
        if (slots.length >= maxSlots + 1) break;
        const covered = slots.some((s) => PATTERN_MUSCLE[s.pattern as Pattern] === m);
        const dayTrains = tpl.slots.some(([p]) => PATTERN_MUSCLE[p] === m || (m === 'glutes' && (p === 'squat' || p === 'hinge')));
        if (covered || !dayTrains) continue;
        const p = FOCUS_PATTERN[m];
        const got = pick(p, 1, inputs, prefs, used);
        if (!got || got.pattern !== p) continue;
        used.add(got.id);
        slots.push({ id: uid(), pattern: p, exerciseId: got.id, tier: 3, ...dose(3, inputs, got.id), sets: 3 });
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

/** Swaps for a slot: same pattern, your gear first, then anything else that trains it. */
export function alternativesFor(pattern: string, inputs: ProgramInputs, prefs: PickPrefs = {}): string[] {
  const p = pattern as Pattern;
  if (!POOL[p]) return [];
  const mine = ranked(p, inputs, prefs);
  const banned = new Set([...inputs.injuries.flatMap((i) => AVOID[i]), ...(prefs.avoid ?? [])]);
  const rest = POOL[p].filter((id) => !mine.includes(id) && !banned.has(id) && getExercise(id));
  return [...mine, ...rest];
}

/** Advance after finishing a program day. Every 6th week is a deload. */
export function advanceProgram(p: Program): Program {
  const next = p.nextDayIndex + 1;
  if (next < p.days.length) return { ...p, nextDayIndex: next };
  const weeksCompleted = p.weeksCompleted + 1;
  return { ...p, nextDayIndex: 0, weeksCompleted, weekStartedAt: Date.now(), deloadWeek: weeksCompleted % 6 === 5 };
}

export function allCandidateIds(): string[] {
  return [...new Set(Object.values(POOL).flat())];
}
