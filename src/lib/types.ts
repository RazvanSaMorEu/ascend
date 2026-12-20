import { translated } from './i18n';

export type Muscle =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'forearms'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core';

export const MUSCLES: Muscle[] = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps', 'forearms',
  'quads', 'hamstrings', 'glutes', 'calves', 'core',
];

const MUSCLE_LABEL_EN: Record<Muscle, string> = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps',
  forearms: 'Forearms', quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core',
};

/** Muscle names in the current language. */
export const MUSCLE_LABEL = translated(MUSCLE_LABEL_EN, 'muscle');

export type Equipment = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'kettlebell' | 'band' | 'bodyweight' | 'other';
export type LoadType = 'weight' | 'bodyweight' | 'timed' | 'cardio';

export type Exercise = {
  id: string;
  name: string;
  muscle: Muscle;
  secondary: Muscle[];
  equipment: Equipment;
  load: LoadType;
  category: string;
  mechanic: 'compound' | 'isolation' | null;
  level: string;
  images: string[];
  steps: string[];
  custom?: boolean;
};

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure';

export type WorkSet = {
  id: string;
  type: SetType;
  weightKg?: number; // for bodyweight exercises: added weight
  reps?: number;
  durationSec?: number;
  distanceM?: number;
  rpe?: number; // 6–10
  rir?: number; // 0–5
  done: boolean;
  completedAt?: number;
  note?: string;
};

export type WorkoutExercise = {
  id: string;
  exerciseId: string;
  supersetId?: string;
  restSec?: number;
  note?: string;
  target?: { sets: number; repMin: number; repMax: number; slotId?: string };
  sets: WorkSet[];
};

export type Workout = {
  id: string;
  name: string;
  startedAt: number;
  endedAt?: number;
  programId?: string;
  programDayId?: string;
  note?: string;
  bodyweightKg?: number;
  exercises: WorkoutExercise[];
  updatedAt: number;
  deleted?: boolean;
};

export type Sex = 'male' | 'female';
export type Goal = 'strength' | 'muscle' | 'general' | 'lose_fat';
export type Experience = 'new' | 'under_1y' | '1_3y' | '3y_plus';
export type EquipmentAccess = 'full_gym' | 'dumbbells' | 'home';
export type Injury = 'shoulder' | 'elbow' | 'wrist' | 'lower_back' | 'knee' | 'hip';

export type Profile = {
  name: string;
  username: string;
  sex: Sex;
  birthYear: number;
  bodyweightKg: number;
  heightCm?: number;
  goal: Goal;
  experience: Experience;
  onboarded: boolean;
};

export type Units = 'kg' | 'lb';
export type EffortMode = 'off' | 'rpe' | 'rir';

export type Settings = {
  units: Units;
  defaultRestSec: number;
  effort: EffortMode;
  autoRest: boolean;
  haptics: boolean;
  keepAwake: boolean;
  barKg: number;
  platesKg: number[];
  platesLb: number[];
  restNotifications: boolean;
  /** UI language; unset means follow the phone. */
  lang?: 'en' | 'ro';
};

export type ProgramSlot = {
  id: string;
  pattern: string;
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  tier: 1 | 2 | 3;
};

export type ProgramDay = { id: string; name: string; focus: string; slots: ProgramSlot[] };

export type ProgramInputs = {
  daysPerWeek: number;
  minutes: 30 | 45 | 60 | 90;
  equipment: EquipmentAccess;
  /** Exact gear allowed; overrides `equipment` when set. */
  gear?: import('./gear').Gear[];
  /** Which kind of exercise to prefer when several fit. */
  favour?: import('./gear').Favour;
  injuries: Injury[];
  focus: Muscle[];
  goal: Goal;
  experience: Experience;
};

export type Program = {
  id: string;
  name: string;
  split: string;
  inputs: ProgramInputs;
  days: ProgramDay[];
  nextDayIndex: number;
  createdAt: number;
  weekStartedAt: number;
  weeksCompleted: number;
  deloadWeek: boolean;
};

export type BodyweightLog = { date: string; kg: number };

export type ExercisePrefs = {
  restSec?: number;
  incrementKg?: number;
  note?: string;
  /** Never put this in a generated program. */
  avoid?: boolean;
  /** Put this first whenever it fits a slot. */
  favourite?: boolean;
};
