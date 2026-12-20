import { tr, translated } from './i18n';
import type { Equipment, EquipmentAccess, Exercise } from './types';

/** Gear a person can choose. "bodyweight" includes a pull-up bar and dip bars. */
export type Gear = Exclude<Equipment, 'other'>;
export const GEAR: Gear[] = ['barbell', 'dumbbell', 'cable', 'machine', 'kettlebell', 'band', 'bodyweight'];

export const GEAR_LABEL: Record<Gear, string> = translated({
  barbell: 'Barbell',
  dumbbell: 'Dumbbells',
  cable: 'Cables',
  machine: 'Machines',
  kettlebell: 'Kettlebells',
  band: 'Bands',
  bodyweight: 'Bodyweight & bars',
}, 'gear');

export type Favour = 'none' | 'free' | 'machines' | 'cables' | 'stable';

export const FAVOUR_LABEL: Record<Favour, string> = translated({
  none: 'Best for results',
  free: 'Free weights',
  machines: 'Machines',
  cables: 'Cables',
  stable: 'Machines & cables',
}, 'gear');

/** Presets for the gear picker; "custom" is any other combination. */
export const GEAR_PRESETS: { key: string; label: string; gear: Gear[] }[] = [
  { key: 'full', label: 'Full gym', gear: [...GEAR] },
  { key: 'mc', label: 'Machines + cables', gear: ['machine', 'cable'] },
  { key: 'm', label: 'Machines only', gear: ['machine'] },
  { key: 'c', label: 'Cables only', gear: ['cable'] },
  { key: 'free', label: 'Free weights', gear: ['barbell', 'dumbbell', 'bodyweight'] },
  { key: 'db', label: 'Dumbbells only', gear: ['dumbbell'] },
  { key: 'home', label: 'Home (bodyweight + bands)', gear: ['bodyweight', 'band'] },
];

/** The library files some gear as "other"; this is what you actually need for them. */
const OTHER_GEAR: Record<string, Gear> = {
  Trap_Bar_Deadlift: 'barbell',
  'Dips_-_Chest_Version': 'bodyweight',
  Parallel_Bar_Dip: 'bodyweight',
  Inverted_Row: 'bodyweight',
  Inverted_Row_with_Straps: 'bodyweight',
  Bodyweight_Mid_Row: 'bodyweight',
  Ab_Roller: 'bodyweight',
  'Band_Assisted_Pull-Up': 'band',
  Seated_Band_Hamstring_Curl: 'band',
  'Weighted_Sit-Ups_-_With_Bands': 'band',
  Hyperextensions_Back_Extensions: 'machine',
  Weighted_Pull_Ups: 'bodyweight',
  'Chin-Up': 'bodyweight',
  Mixed_Grip_Chin: 'bodyweight',
  Muscle_Up: 'bodyweight',
  Ring_Dips: 'bodyweight',
  Knee_Hip_Raise_On_Parallel_Bars: 'bodyweight',
  Front_Plate_Raise: 'barbell',
  Reverse_Plate_Curls: 'barbell',
  Plate_Twist: 'barbell',
  Weighted_Crunches: 'dumbbell',
  Weighted_Squat: 'barbell',
};

/** The gear an exercise needs, or null when it is none of the choosable kinds. */
export function gearOf(e: Pick<Exercise, 'id' | 'equipment'>): Gear | null {
  if (e.equipment !== 'other') return e.equipment;
  return OTHER_GEAR[e.id] ?? null;
}

/** True when the exercise can be done with the chosen gear. "other" without a mapping needs full gear access. */
export function fitsGear(e: Pick<Exercise, 'id' | 'equipment'>, gear: Gear[]): boolean {
  const g = gearOf(e);
  if (g) return gear.includes(g);
  return gear.length === GEAR.length;
}

/** Older programs stored a single access level; map it to gear. */
export function gearFromAccess(a: EquipmentAccess): Gear[] {
  if (a === 'dumbbells') return ['dumbbell', 'bodyweight'];
  if (a === 'home') return ['bodyweight', 'band'];
  return [...GEAR];
}

export function accessFromGear(gear: Gear[]): EquipmentAccess {
  if (gear.length === GEAR.length || gear.includes('barbell') || gear.includes('machine') || gear.includes('cable')) return 'full_gym';
  if (gear.includes('dumbbell') || gear.includes('kettlebell')) return 'dumbbells';
  return 'home';
}

export function gearSummary(gear: Gear[]): string {
  const preset = GEAR_PRESETS.find((p) => p.gear.length === gear.length && p.gear.every((g) => gear.includes(g)));
  if (preset) return tr(preset.label);
  return gear.map((g) => GEAR_LABEL[g]).join(', ');
}

/** How well an exercise matches a "favour" preference: lower sorts first. */
export function favourRank(e: Pick<Exercise, 'id' | 'equipment'>, favour: Favour): number {
  if (favour === 'none') return 0;
  const g = gearOf(e);
  switch (favour) {
    case 'free': return g === 'barbell' || g === 'dumbbell' || g === 'kettlebell' ? 0 : g === 'bodyweight' ? 1 : 2;
    case 'machines': return g === 'machine' ? 0 : g === 'cable' ? 1 : 2;
    case 'cables': return g === 'cable' ? 0 : g === 'machine' ? 1 : 2;
    case 'stable': return g === 'machine' || g === 'cable' ? 0 : 1;
  }
}
