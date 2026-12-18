import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { getExercise, setCustomExercises } from '@/lib/exercises';
import { dayKey, uid } from '@/lib/math';
import { advanceProgram } from '@/lib/program';
import { defaultRange, suggest } from '@/lib/progression';
import { exerciseHistory } from '@/lib/stats';
import type {
  BodyweightLog, Exercise, ExercisePrefs, Profile, Program, ProgramDay, Settings, WorkSet, Workout, WorkoutExercise,
} from '@/lib/types';

export type Rest = { endsAt: number; duration: number; label: string } | null;

export type CloudConfig = { url: string; anonKey: string } | null;

type State = {
  profile: Profile;
  settings: Settings;
  workouts: Workout[];
  activeId: string | null;
  customExercises: Exercise[];
  program: Program | null;
  bodyweights: BodyweightLog[];
  prefs: Record<string, ExercisePrefs>;
  rest: Rest;
  cloud: CloudConfig;
  lastSyncAt: number;
  hydrated: boolean;
};

type Actions = {
  setProfile: (p: Partial<Profile>) => void;
  setSettings: (s: Partial<Settings>) => void;
  setPrefs: (exerciseId: string, p: Partial<ExercisePrefs>) => void;
  setCloud: (c: CloudConfig) => void;
  markSynced: (t: number) => void;
  mergeRemoteWorkouts: (ws: Workout[]) => void;

  startWorkout: (opts?: { day?: ProgramDay; name?: string; copyOf?: string }) => string;
  updateWorkout: (id: string, patch: Partial<Workout>) => void;
  addExercise: (workoutId: string, exerciseId: string, supersetWith?: string) => void;
  replaceExercise: (workoutId: string, weId: string, exerciseId: string) => void;
  removeExercise: (workoutId: string, weId: string) => void;
  moveExercise: (workoutId: string, weId: string, dir: -1 | 1) => void;
  toggleSuperset: (workoutId: string, weId: string) => void;
  updateExercise: (workoutId: string, weId: string, patch: Partial<WorkoutExercise>) => void;
  addSet: (workoutId: string, weId: string, type?: WorkSet['type']) => void;
  addWarmups: (workoutId: string, weId: string, sets: { weightKg: number; reps: number }[]) => void;
  updateSet: (workoutId: string, weId: string, setId: string, patch: Partial<WorkSet>) => void;
  removeSet: (workoutId: string, weId: string, setId: string) => void;
  completeSet: (workoutId: string, weId: string, setId: string) => void;
  finishWorkout: (id: string) => void;
  discardWorkout: (id: string) => void;
  deleteWorkout: (id: string) => void;

  startRest: (seconds: number, label: string) => void;
  adjustRest: (delta: number) => void;
  stopRest: () => void;

  addCustomExercise: (e: Omit<Exercise, 'id' | 'custom' | 'images' | 'steps' | 'category' | 'level'>) => string;
  setProgram: (p: Program | null) => void;
  updateProgramDay: (dayId: string, day: ProgramDay) => void;
  logBodyweight: (kg: number, date?: string) => void;
  importData: (data: Partial<State>) => void;
  resetAll: () => void;
};

const defaults: State = {
  profile: {
    name: '', username: '', sex: 'male', birthYear: 1998, bodyweightKg: 75, goal: 'muscle', experience: 'under_1y', onboarded: false,
  },
  settings: {
    units: 'kg', defaultRestSec: 120, effort: 'rir', autoRest: true, haptics: true, keepAwake: true, barKg: 20,
    platesKg: [25, 20, 15, 10, 5, 2.5, 1.25], platesLb: [45, 35, 25, 10, 5, 2.5], restNotifications: true,
  },
  workouts: [],
  activeId: null,
  customExercises: [],
  program: null,
  bodyweights: [],
  prefs: {},
  rest: null,
  cloud: null,
  lastSyncAt: 0,
  hydrated: false,
};

const touch = (w: Workout): Workout => ({ ...w, updatedAt: Date.now() });

function mapWorkout(ws: Workout[], id: string, f: (w: Workout) => Workout) {
  return ws.map((w) => (w.id === id ? touch(f(w)) : w));
}
function mapExercise(w: Workout, weId: string, f: (e: WorkoutExercise) => WorkoutExercise): Workout {
  return { ...w, exercises: w.exercises.map((e) => (e.id === weId ? f(e) : e)) };
}

/** Pre-fill sets for an exercise from progression, so logging is mostly tapping ✓. */
function plannedSets(state: State, exerciseId: string, target?: WorkoutExercise['target']): WorkSet[] {
  const hist = exerciseHistory(state.workouts, exerciseId);
  const ex = getExercise(exerciseId);
  const [dMin, dMax] = defaultRange(ex, state.profile.goal === 'strength' ? 'strength' : 'muscle');
  const s = suggest(exerciseId, hist, {
    units: state.settings.units,
    sets: target?.sets ?? (hist[0]?.sets.filter((x) => x.type !== 'warmup').length || 3),
    repMin: target?.repMin ?? dMin,
    repMax: target?.repMax ?? dMax,
    goal: state.profile.goal,
    incrementKg: state.prefs[exerciseId]?.incrementKg,
    deload: state.program?.deloadWeek && !!target,
  });
  return Array.from({ length: s.sets }, () => ({
    id: uid(),
    type: 'normal' as const,
    weightKg: s.weightKg,
    reps: s.reps,
    durationSec: s.durationSec,
    done: false,
  }));
}

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...defaults,
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      setPrefs: (id, p) => set((s) => ({ prefs: { ...s.prefs, [id]: { ...s.prefs[id], ...p } } })),
      setCloud: (c) => set({ cloud: c }),
      markSynced: (t) => set({ lastSyncAt: t }),
      mergeRemoteWorkouts: (remote) =>
        set((s) => {
          const map = new Map(s.workouts.map((w) => [w.id, w]));
          for (const r of remote) {
            const l = map.get(r.id);
            if (!l || r.updatedAt > l.updatedAt) map.set(r.id, r);
          }
          return { workouts: [...map.values()] };
        }),

      startWorkout: (opts) => {
        const s = get();
        if (s.activeId && s.workouts.find((w) => w.id === s.activeId && !w.endedAt)) return s.activeId;
        const id = uid();
        let exercises: WorkoutExercise[] = [];
        if (opts?.day) {
          exercises = opts.day.slots.map((slot) => {
            const target = { sets: slot.sets, repMin: slot.repMin, repMax: slot.repMax, slotId: slot.id };
            return { id: uid(), exerciseId: slot.exerciseId, restSec: slot.restSec, target, sets: plannedSets(s, slot.exerciseId, target) };
          });
        } else if (opts?.copyOf) {
          const src = s.workouts.find((w) => w.id === opts.copyOf);
          exercises = (src?.exercises ?? []).map((e) => ({
            id: uid(), exerciseId: e.exerciseId, supersetId: e.supersetId, restSec: e.restSec, target: e.target,
            sets: plannedSets(s, e.exerciseId, e.target ?? { sets: e.sets.filter((x) => x.type !== 'warmup').length || 3, repMin: 0, repMax: 0 }).map((x) => x),
          }));
        }
        const w: Workout = {
          id,
          name: opts?.day?.name ?? opts?.name ?? defaultName(),
          startedAt: Date.now(),
          programId: opts?.day ? s.program?.id : undefined,
          programDayId: opts?.day?.id,
          bodyweightKg: s.profile.bodyweightKg,
          exercises,
          updatedAt: Date.now(),
        };
        set({ workouts: [...s.workouts, w], activeId: id });
        return id;
      },
      updateWorkout: (id, patch) => set((s) => ({ workouts: mapWorkout(s.workouts, id, (w) => ({ ...w, ...patch })) })),
      addExercise: (wid, exerciseId, supersetWith) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) => {
            const we: WorkoutExercise = { id: uid(), exerciseId, sets: plannedSets(s, exerciseId) };
            if (!supersetWith) return { ...w, exercises: [...w.exercises, we] };
            const idx = w.exercises.findIndex((e) => e.id === supersetWith);
            const host = w.exercises[idx];
            const sid = host?.supersetId ?? uid();
            const list = w.exercises.map((e) => (e.id === supersetWith ? { ...e, supersetId: sid } : e));
            let end = idx;
            while (end + 1 < list.length && list[end + 1].supersetId === sid) end++;
            list.splice(end + 1, 0, { ...we, supersetId: sid });
            return { ...w, exercises: list };
          }),
        })),
      replaceExercise: (wid, weId, exerciseId) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) =>
            mapExercise(w, weId, (e) => ({ ...e, exerciseId, sets: plannedSets(s, exerciseId, e.target) })),
          ),
        })),
      removeExercise: (wid, weId) =>
        set((s) => ({ workouts: mapWorkout(s.workouts, wid, (w) => ({ ...w, exercises: w.exercises.filter((e) => e.id !== weId) })) })),
      moveExercise: (wid, weId, dir) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) => {
            const list = [...w.exercises];
            const i = list.findIndex((e) => e.id === weId);
            const j = i + dir;
            if (i < 0 || j < 0 || j >= list.length) return w;
            [list[i], list[j]] = [list[j], list[i]];
            return { ...w, exercises: list };
          }),
        })),
      toggleSuperset: (wid, weId) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) => {
            const list = [...w.exercises];
            const i = list.findIndex((e) => e.id === weId);
            if (i < 0) return w;
            if (list[i].supersetId) {
              const sid = list[i].supersetId;
              list[i] = { ...list[i], supersetId: undefined };
              const left = list.filter((e) => e.supersetId === sid);
              if (left.length === 1) {
                const k = list.findIndex((e) => e.supersetId === sid);
                list[k] = { ...list[k], supersetId: undefined };
              }
              return { ...w, exercises: list };
            }
            const next = list[i + 1];
            if (!next) return w;
            const sid = next.supersetId ?? uid();
            list[i] = { ...list[i], supersetId: sid };
            list[i + 1] = { ...next, supersetId: sid };
            return { ...w, exercises: list };
          }),
        })),
      updateExercise: (wid, weId, patch) =>
        set((s) => ({ workouts: mapWorkout(s.workouts, wid, (w) => mapExercise(w, weId, (e) => ({ ...e, ...patch }))) })),
      addSet: (wid, weId, type = 'normal') =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) =>
            mapExercise(w, weId, (e) => {
              const prev = [...e.sets].reverse().find((x) => x.type !== 'warmup') ?? e.sets[e.sets.length - 1];
              const ns: WorkSet = {
                id: uid(), type, done: false,
                weightKg: type === 'drop' && prev?.weightKg ? Math.round(prev.weightKg * 0.8 * 2) / 2 : prev?.weightKg,
                reps: prev?.reps, durationSec: prev?.durationSec,
              };
              return { ...e, sets: [...e.sets, ns] };
            }),
          ),
        })),
      addWarmups: (wid, weId, warm) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) =>
            mapExercise(w, weId, (e) => ({
              ...e,
              sets: [
                ...warm.map((x) => ({ id: uid(), type: 'warmup' as const, weightKg: x.weightKg, reps: x.reps, done: false })),
                ...e.sets.filter((x) => x.type !== 'warmup'),
              ],
            })),
          ),
        })),
      updateSet: (wid, weId, setId, patch) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) =>
            mapExercise(w, weId, (e) => ({ ...e, sets: e.sets.map((x) => (x.id === setId ? { ...x, ...patch } : x)) })),
          ),
        })),
      removeSet: (wid, weId, setId) =>
        set((s) => ({
          workouts: mapWorkout(s.workouts, wid, (w) => mapExercise(w, weId, (e) => ({ ...e, sets: e.sets.filter((x) => x.id !== setId) }))),
        })),
      completeSet: (wid, weId, setId) => {
        const s = get();
        const w = s.workouts.find((x) => x.id === wid);
        const we = w?.exercises.find((e) => e.id === weId);
        const target = we?.sets.find((x) => x.id === setId);
        if (!w || !we || !target) return;
        const done = !target.done;
        // Fill blanks from the placeholder values so a bare tap logs the suggested set.
        set({
          workouts: mapWorkout(s.workouts, wid, (ww) =>
            mapExercise(ww, weId, (e) => ({
              ...e,
              sets: e.sets.map((x) => (x.id === setId ? { ...x, done, completedAt: done ? Date.now() : undefined } : x)),
            })),
          ),
        });
        if (!done || !s.settings.autoRest || w.endedAt) return; // no rest timer when editing a past workout
        // Superset: only rest after the last exercise in the group.
        if (we.supersetId) {
          const group = w.exercises.filter((e) => e.supersetId === we.supersetId);
          if (group[group.length - 1].id !== we.id) return;
        }
        const rest = target.type === 'warmup' ? 45 : (we.restSec ?? s.prefs[we.exerciseId]?.restSec ?? s.settings.defaultRestSec);
        get().startRest(rest, getExercise(we.exerciseId)?.name ?? 'Rest');
      },
      finishWorkout: (id) =>
        set((s) => {
          const w = s.workouts.find((x) => x.id === id);
          if (!w) return {};
          // Drop untouched sets; drop exercises with nothing done.
          const exercises = w.exercises
            .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
            .filter((e) => e.sets.length);
          const program = s.program && w.programId === s.program.id && w.programDayId ? advanceProgram(s.program) : s.program;
          return {
            workouts: mapWorkout(s.workouts, id, (x) => ({ ...x, exercises, endedAt: Date.now() })),
            activeId: s.activeId === id ? null : s.activeId,
            rest: null,
            program,
          };
        }),
      discardWorkout: (id) =>
        set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id), activeId: s.activeId === id ? null : s.activeId, rest: null })),
      deleteWorkout: (id) => set((s) => ({ workouts: mapWorkout(s.workouts, id, (w) => ({ ...w, deleted: true, exercises: [] })) })),

      startRest: (seconds, label) => set({ rest: { endsAt: Date.now() + seconds * 1000, duration: seconds, label } }),
      adjustRest: (delta) =>
        set((s) => (s.rest ? { rest: { ...s.rest, endsAt: s.rest.endsAt + delta * 1000, duration: Math.max(5, s.rest.duration + delta) } } : {})),
      stopRest: () => set({ rest: null }),

      addCustomExercise: (e) => {
        const id = 'custom_' + uid();
        const ex: Exercise = { ...e, id, custom: true, images: [], steps: [], category: 'strength', level: 'intermediate' };
        set((s) => {
          const list = [ex, ...s.customExercises];
          setCustomExercises(list);
          return { customExercises: list };
        });
        return id;
      },
      setProgram: (p) => set({ program: p }),
      updateProgramDay: (dayId, day) =>
        set((s) => (s.program ? { program: { ...s.program, days: s.program.days.map((d) => (d.id === dayId ? day : d)) } } : {})),
      logBodyweight: (kg, date = dayKey(Date.now())) =>
        set((s) => {
          const rest = s.bodyweights.filter((b) => b.date !== date);
          const list = [...rest, { date, kg }].sort((a, b) => a.date.localeCompare(b.date));
          const latest = list[list.length - 1];
          return { bodyweights: list, profile: { ...s.profile, bodyweightKg: latest.kg } };
        }),
      importData: (data) => {
        set((s) => ({ ...s, ...data, hydrated: true }));
        setCustomExercises(get().customExercises);
      },
      resetAll: () => set({ ...defaults, hydrated: true }),
    }),
    {
      name: 'ascend-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => (state) => {
        if (state) setCustomExercises(state.customExercises);
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

function defaultName() {
  const h = new Date().getHours();
  if (h < 11) return 'Morning workout';
  if (h < 17) return 'Afternoon workout';
  return 'Evening workout';
}

export const useActiveWorkout = () =>
  useStore((s) => (s.activeId ? s.workouts.find((w) => w.id === s.activeId && !w.endedAt) ?? null : null));

export function age(profile: Profile) {
  return new Date().getFullYear() - profile.birthYear;
}

/** Exercise likes and dislikes, in the shape the program generator takes. */
export function pickPrefs(prefs: Record<string, ExercisePrefs>) {
  const entries = Object.entries(prefs);
  return {
    avoid: entries.filter(([, p]) => p.avoid).map(([id]) => id),
    favourites: entries.filter(([, p]) => p.favourite).map(([id]) => id),
  };
}
