import { exerciseName } from '@/lib/exercises';
import { computeRanks, overallRank } from '@/lib/standards';
import { bestSetE1rm, finished, prsInWorkout, weeklyStreak, workingSets, workoutDuration, workoutVolume } from '@/lib/stats';
import { startOfWeek } from '@/lib/math';
import type { Workout } from '@/lib/types';
import { age, useStore } from '@/store/store';
import { currentUser, supa } from './client';

let running: Promise<SyncResult> | null = null;

export type SyncResult = { ok: boolean; pushed: number; pulled: number; error?: string };

/** Two-way sync: push local changes, pull remote ones, then publish profile stats and feed summaries. */
export function syncNow(): Promise<SyncResult> {
  if (!running) running = doSync().finally(() => (running = null));
  return running;
}

async function doSync(): Promise<SyncResult> {
  const c = supa();
  const user = await currentUser();
  if (!c || !user) return { ok: false, pushed: 0, pulled: 0, error: 'Not signed in' };
  const st = useStore.getState();
  const since = st.lastSyncAt;
  const startedSync = Date.now();
  try {
    // Push changed finished workouts (active one stays local until it's done).
    const changed = st.workouts.filter((w) => w.updatedAt > since && (w.endedAt || w.deleted));
    if (changed.length) {
      const rows = changed.map((w) => ({
        id: w.id, user_id: user.id, doc: w, started_at: new Date(w.startedAt).toISOString(),
        updated_at: new Date(w.updatedAt).toISOString(), deleted: !!w.deleted,
      }));
      for (let i = 0; i < rows.length; i += 100) {
        const { error } = await c.from('workouts').upsert(rows.slice(i, i + 100));
        if (error) throw error;
      }
      const summaries = changed.map((w) => summaryRow(w, st.workouts, user.id));
      for (let i = 0; i < summaries.length; i += 100) {
        const { error } = await c.from('workout_summaries').upsert(summaries.slice(i, i + 100));
        if (error) throw error;
      }
    }

    // Pull remote changes (other devices / reinstall restore).
    const { data, error } = await c
      .from('workouts')
      .select('doc, updated_at')
      .gt('updated_at', new Date(since).toISOString())
      .order('updated_at', { ascending: true })
      .limit(1000);
    if (error) throw error;
    const remote = (data ?? []).map((r) => r.doc as Workout);
    if (remote.length) useStore.getState().mergeRemoteWorkouts(remote);

    await publishStats(user.id);
    useStore.getState().markSynced(startedSync);
    return { ok: true, pushed: changed.length, pulled: remote.length };
  } catch (e) {
    return { ok: false, pushed: 0, pulled: 0, error: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e) };
  }
}

function summaryRow(w: Workout, all: Workout[], userId: string) {
  const prs = w.endedAt && !w.deleted ? prsInWorkout(all, w) : [];
  return {
    id: w.id,
    user_id: userId,
    title: w.name,
    started_at: new Date(w.startedAt).toISOString(),
    duration_sec: Math.round(workoutDuration(w)),
    volume_kg: Math.round(workoutVolume(w)),
    sets: workingSets(w),
    exercises: w.exercises.slice(0, 12).map((e) => ({
      name: exerciseName(e.exerciseId),
      sets: e.sets.filter((s) => s.done && s.type !== 'warmup').length,
      best: e.sets.reduce((b, s) => ((s.weightKg ?? 0) > (b.weightKg ?? 0) ? s : b), e.sets[0] ?? { weightKg: 0, reps: 0 }),
    })).map((e) => ({ name: e.name, sets: e.sets, kg: e.best?.weightKg ?? 0, reps: e.best?.reps ?? 0 })),
    prs: prs.map((p) => ({ name: exerciseName(p.exerciseId), kind: p.kind, value: p.value })),
    deleted: !!w.deleted,
  };
}

async function publishStats(userId: string) {
  const c = supa();
  if (!c) return;
  const st = useStore.getState();
  const body = { sex: st.profile.sex, bodyweightKg: st.profile.bodyweightKg, age: age(st.profile) };
  const ranks = computeRanks(st.workouts, body);
  const overall = overallRank(ranks);
  const week = startOfWeek(Date.now());
  const done = finished(st.workouts);
  const thisWeek = done.filter((w) => w.startedAt >= week);
  const muscle_scores = Object.fromEntries(Object.entries(ranks).map(([m, r]) => [m, Math.round(r.score * 100) / 100]));
  const { error } = await c.from('profiles').upsert({
    id: userId,
    username: st.profile.username,
    display_name: st.profile.name,
    overall_score: Math.round(overall.score * 100) / 100,
    muscle_scores,
    weekly_volume_kg: Math.round(thisWeek.reduce((t, w) => t + workoutVolume(w), 0)),
    weekly_sessions: thisWeek.length,
    streak_weeks: weeklyStreak(st.workouts),
    total_workouts: done.length,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;

  // Best e1RM per lift (only lifts with weight).
  const bests = new Map<string, number>();
  for (const w of done) for (const e of w.exercises) {
    const b = bestSetE1rm(e);
    if (b > (bests.get(e.exerciseId) ?? 0)) bests.set(e.exerciseId, b);
  }
  const rows = [...bests].map(([exercise_id, v]) => ({ user_id: userId, exercise_id, e1rm_kg: Math.round(v * 10) / 10, updated_at: new Date().toISOString() }));
  for (let i = 0; i < rows.length; i += 200) {
    const { error: e2 } = await c.from('lift_bests').upsert(rows.slice(i, i + 200));
    if (e2) throw e2;
  }
}
