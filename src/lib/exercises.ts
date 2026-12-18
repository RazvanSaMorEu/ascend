import raw from '@/data/exercises.json';
import { type Gear, gearOf } from './gear';
import type { Exercise } from './types';

const IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

export const LIBRARY: Exercise[] = raw as Exercise[];
const byId = new Map(LIBRARY.map((e) => [e.id, e]));

let customs: Exercise[] = [];
export function setCustomExercises(list: Exercise[]) {
  customs = list;
  for (const e of list) byId.set(e.id, e);
}

export function allExercises(): Exercise[] {
  return customs.length ? [...customs, ...LIBRARY] : LIBRARY;
}

export function getExercise(id: string): Exercise | undefined {
  return byId.get(id);
}

export function exerciseName(id: string): string {
  return byId.get(id)?.name ?? id.replace(/_/g, ' ');
}

export function imageUrl(path: string) {
  return IMAGE_BASE + path;
}

/** Strength-training exercises people actually log, shown first in pickers. */
export const POPULAR = [
  'Barbell_Bench_Press_-_Medium_Grip', 'Barbell_Squat', 'Barbell_Deadlift', 'Standing_Military_Press',
  'Bent_Over_Barbell_Row', 'Pullups', 'Wide-Grip_Lat_Pulldown', 'Incline_Dumbbell_Press', 'Dumbbell_Bench_Press',
  'Dumbbell_Shoulder_Press', 'Romanian_Deadlift', 'Leg_Press', 'Leg_Extensions', 'Lying_Leg_Curls',
  'Seated_Cable_Rows', 'Side_Lateral_Raise', 'Barbell_Curl', 'Hammer_Curls', 'Triceps_Pushdown_-_Rope_Attachment',
  'EZ-Bar_Skullcrusher', 'Barbell_Hip_Thrust', 'Standing_Calf_Raises', 'Face_Pull', 'Chin-Up',
  'Dips_-_Triceps_Version', 'Cable_Crunch', 'Hanging_Leg_Raise', 'Plank', 'Hack_Squat', 'Butterfly',
];

/** `gear`: show only exercises done with one of these. */
export function searchExercises(query: string, filter?: { muscle?: string; equipment?: string; gear?: Gear[] }) {
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const pop = new Map(POPULAR.map((id, i) => [id, i]));
  return allExercises()
    .filter((e) => (!filter?.muscle || e.muscle === filter.muscle) && (!filter?.equipment || e.equipment === filter.equipment))
    .filter((e) => {
      if (!filter?.gear?.length) return true;
      const g = gearOf(e);
      return !!g && filter.gear.includes(g);
    })
    .filter((e) => {
      if (!words.length) return true;
      const n = e.name.toLowerCase();
      return words.every((w) => n.includes(w));
    })
    .sort((a, b) => {
      const pa = a.custom ? -1 : (pop.get(a.id) ?? 999);
      const pb = b.custom ? -1 : (pop.get(b.id) ?? 999);
      if (pa !== pb) return pa - pb;
      if (q) {
        const sa = a.name.toLowerCase().startsWith(q) ? 0 : 1;
        const sb = b.name.toLowerCase().startsWith(q) ? 0 : 1;
        if (sa !== sb) return sa - sb;
      }
      const ca = a.category === 'strength' || a.category === 'powerlifting' ? 0 : 1;
      const cb = b.category === 'strength' || b.category === 'powerlifting' ? 0 : 1;
      if (ca !== cb) return ca - cb;
      return a.name.localeCompare(b.name);
    });
}
