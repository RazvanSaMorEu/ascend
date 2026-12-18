import assert from 'node:assert/strict';
import { test } from 'node:test';

import { e1rm, platesPerSide, warmupSets, weightFor } from '../src/lib/math';
import { nextStep } from '../src/lib/next-step';
import { allCandidateIds, generateProgram, advanceProgram } from '../src/lib/program';
import { suggest } from '../src/lib/progression';
import { computeRanks, FACTORS, overallRank, rankFromScore, REFERENCE, scoreFor } from '../src/lib/standards';
import { dayStreak, exerciseHistory, prsInWorkout } from '../src/lib/stats';
import { getExercise } from '../src/lib/exercises';
import type { Workout } from '../src/lib/types';

const body = { sex: 'male' as const, bodyweightKg: 80, age: 28 };
let n = 0;
const wk = (daysAgo: number, exerciseId: string, sets: [number, number, number?][]): Workout => {
  const t = Date.now() - daysAgo * 864e5;
  return {
    id: `w${n++}`, name: 'Test', startedAt: t, endedAt: t + 3600e3, updatedAt: t,
    exercises: [{ id: `e${n}`, exerciseId, sets: sets.map(([w, r, rir], i) => ({ id: `s${n}-${i}`, type: 'normal', weightKg: w, reps: r, rir, done: true })) }],
  };
};

test('every exercise id referenced by standards and programs exists', () => {
  const ids = [...Object.keys(FACTORS), ...Object.values(REFERENCE).map((r) => r.lift), ...allCandidateIds()];
  const missing = ids.filter((id) => !getExercise(id));
  assert.deepEqual(missing, []);
});

test('e1rm is sane', () => {
  assert.equal(e1rm(100, 1), 100);
  assert.ok(Math.abs(e1rm(100, 5) - 112.5) < 0.1);
  assert.ok(e1rm(100, 5, 2) > e1rm(100, 5));
  assert.ok(Math.abs(weightFor(e1rm(80, 8), 8) - 80) < 0.01);
});

test('plates and warm-ups', () => {
  assert.deepEqual(platesPerSide(100, 20, [25, 20, 15, 10, 5, 2.5, 1.25]).used, [25, 15]);
  assert.equal(platesPerSide(101, 20, [25, 20, 15, 10, 5, 2.5, 1.25]).leftover, 1);
  const w = warmupSets(100, 20, 2.5);
  assert.equal(w[0].weightKg, 20);
  assert.ok(w.every((s) => s.weightKg < 100));
});

test('rank ladder: 1x bodyweight bench is Gold III for 80kg male', () => {
  const ranks = computeRanks([wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[80, 1]])], body);
  assert.equal(ranks.chest.label, 'Gold III');
  assert.equal(rankFromScore(0).label, 'Iron III');
  assert.equal(rankFromScore(6.5).label, 'Ascendant');
  assert.ok(scoreFor(160, 'chest', body) >= 6);
});

test('dumbbell bench converts per hand', () => {
  const db = computeRanks([wk(1, 'Dumbbell_Bench_Press', [[32, 1]])], body);
  // 32 / 0.4 = 80 kg bench equivalent → Gold III
  assert.equal(db.chest.label, 'Gold III');
  assert.equal(db.chest.bestLift?.estimated, false);
});

test('warm-up sets do not count toward ranks', () => {
  const w = wk(1, 'Barbell_Squat', [[200, 1]]);
  w.exercises[0].sets[0].type = 'warmup';
  assert.equal(computeRanks([w], body).quads.score, 0);
});

test('female and older lifters get scaled standards', () => {
  const w = [wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[50, 1]])];
  const m = computeRanks(w, { sex: 'male', bodyweightKg: 60, age: 30 }).chest.score;
  const f = computeRanks(w, { sex: 'female', bodyweightKg: 60, age: 30 }).chest.score;
  const old = computeRanks(w, { sex: 'male', bodyweightKg: 60, age: 60 }).chest.score;
  assert.ok(f > m && old > m);
});

test('overall rank and next step text', () => {
  const ws = [wk(2, 'Barbell_Squat', [[100, 5]]), wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[70, 5]])];
  const ranks = computeRanks(ws, body);
  const o = overallRank(ranks);
  assert.ok(o.score > 0);
  const step = nextStep(ranks.quads, body, 'kg');
  assert.match(step ?? '', /Barbell Squat \d+(\.\d+)? kg × 5/);
  const pull = nextStep(computeRanks([wk(1, 'Pullups', [[0, 8]])], body).back, body, 'kg');
  assert.ok(pull && /Pullups/.test(pull));
});

test('progression: increase after hitting top of range, hold after miss', () => {
  const hit = [wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[80, 10], [80, 10], [80, 10]])];
  const s1 = suggest('Barbell_Bench_Press_-_Medium_Grip', exerciseHistory(hit, 'Barbell_Bench_Press_-_Medium_Grip'), { units: 'kg', repMin: 6, repMax: 10 });
  assert.equal(s1.kind, 'increase');
  assert.equal(s1.weightKg, 82.5);
  const miss = [wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[80, 7], [80, 5], [80, 4]])];
  const s2 = suggest('Barbell_Bench_Press_-_Medium_Grip', exerciseHistory(miss, 'Barbell_Bench_Press_-_Medium_Grip'), { units: 'kg', repMin: 6, repMax: 10 });
  assert.equal(s2.kind, 'hold');
  assert.equal(s2.weightKg, 80);
  const mid = [wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[80, 8], [80, 7], [80, 7]])];
  const s3 = suggest('Barbell_Bench_Press_-_Medium_Grip', exerciseHistory(mid, 'Barbell_Bench_Press_-_Medium_Grip'), { units: 'kg', repMin: 6, repMax: 10 });
  assert.equal(s3.kind, 'reps');
  assert.equal(s3.reps, 9);
  // Near failure at the top doesn't add weight
  const grind = [wk(1, 'Barbell_Bench_Press_-_Medium_Grip', [[80, 10, 0], [80, 10, 0]])];
  assert.equal(suggest('Barbell_Bench_Press_-_Medium_Grip', exerciseHistory(grind, 'Barbell_Bench_Press_-_Medium_Grip'), { units: 'kg', repMin: 6, repMax: 10 }).kind, 'hold');
  // lb users get 10 lb jumps on lower-body barbell lifts
  const sq = [wk(1, 'Barbell_Squat', [[100, 10], [100, 10]])];
  const s4 = suggest('Barbell_Squat', exerciseHistory(sq, 'Barbell_Squat'), { units: 'lb', repMin: 6, repMax: 10 });
  assert.ok(Math.abs((s4.weightKg! - 100) * 2.20462 - 10) < 1.5);
});

test('progression: plateau triggers deload', () => {
  const ws = [10, 8, 6, 4, 2].map((d) => wk(d, 'Barbell_Squat', [[120, 5], [120, 4]]));
  const s = suggest('Barbell_Squat', exerciseHistory(ws, 'Barbell_Squat'), { units: 'kg', repMin: 5, repMax: 8 });
  assert.equal(s.kind, 'deload');
  assert.ok((s.weightKg ?? 0) < 120);
});

test('PR detection skips the first session and catches a heavier one', () => {
  const a = wk(3, 'Barbell_Squat', [[100, 5]]);
  const b = wk(1, 'Barbell_Squat', [[105, 5]]);
  assert.equal(prsInWorkout([a], a).length, 0);
  const prs = prsInWorkout([a, b], b);
  assert.equal(prs[0]?.kind, 'e1rm');
});

test('program generator respects days, time, equipment and injuries', () => {
  for (const days of [2, 3, 4, 5, 6]) {
    for (const equipment of ['full_gym', 'dumbbells', 'home'] as const) {
      const p = generateProgram({ daysPerWeek: days, minutes: 60, equipment, injuries: [], focus: [], goal: 'muscle', experience: '1_3y' });
      assert.equal(p.days.length, days);
      for (const d of p.days) {
        assert.ok(d.slots.length >= 3 && d.slots.length <= 7, `${days}d ${equipment} ${d.name} has ${d.slots.length}`);
        assert.equal(new Set(d.slots.map((s) => s.exerciseId)).size, d.slots.length);
        for (const s of d.slots) assert.ok(getExercise(s.exerciseId));
      }
    }
  }
  const short = generateProgram({ daysPerWeek: 3, minutes: 30, equipment: 'full_gym', injuries: [], focus: [], goal: 'muscle', experience: 'new' });
  assert.ok(short.days.every((d) => d.slots.length <= 4));
  const hurt = generateProgram({ daysPerWeek: 4, minutes: 60, equipment: 'full_gym', injuries: ['lower_back', 'shoulder'], focus: [], goal: 'strength', experience: '3y_plus' });
  const all = hurt.days.flatMap((d) => d.slots.map((s) => s.exerciseId));
  for (const bad of ['Barbell_Deadlift', 'Bent_Over_Barbell_Row', 'Barbell_Squat', 'Standing_Military_Press', 'Barbell_Bench_Press_-_Medium_Grip']) assert.ok(!all.includes(bad), bad);
  const focus = generateProgram({ daysPerWeek: 3, minutes: 60, equipment: 'full_gym', injuries: [], focus: ['calves'], goal: 'muscle', experience: '1_3y' });
  assert.ok(focus.days.flatMap((d) => d.slots).some((s) => getExercise(s.exerciseId)?.muscle === 'calves'));
});

test('program advances and schedules a deload every 6th week', () => {
  let p = generateProgram({ daysPerWeek: 2, minutes: 45, equipment: 'full_gym', injuries: [], focus: [], goal: 'muscle', experience: '1_3y' });
  let deloads = 0;
  for (let i = 0; i < 12 * 2; i++) {
    p = advanceProgram(p);
    if (p.nextDayIndex === 0 && p.deloadWeek) deloads++;
  }
  assert.equal(p.weeksCompleted, 12);
  assert.equal(deloads, 2);
});

test('day streak survives up to 2 rest days in a row', () => {
  const now = new Date(2026, 5, 20, 18).getTime();
  const day = (ago: number): Workout => {
    const t = new Date(2026, 5, 20 - ago, 10).getTime();
    return { id: `d${ago}`, name: 'D', startedAt: t, endedAt: t + 3600e3, updatedAt: t, exercises: [] };
  };
  // trained 0,2,5 days ago (gaps of 1 and 2 rest days) then a 3-day gap before day 9
  const s = dayStreak([day(0), day(2), day(5), day(9)], now);
  assert.equal(s.days, 3);
  assert.equal(s.trainedToday, true);
  const later = dayStreak([day(2), day(5)], now); // 1 rest day so far today
  assert.equal(later.alive, true);
  assert.equal(later.days, 2);
  assert.equal(later.restLeft, 1);
  const lastCall = dayStreak([day(3)], now); // two full rest days: must train today
  assert.equal(lastCall.alive, true);
  assert.equal(lastCall.restLeft, 0);
  assert.equal(dayStreak([day(4)], now).alive, false);
});

import { LIBRARY } from '../src/lib/exercises';
import { GEAR, fitsGear } from '../src/lib/gear';
import { alternativesFor } from '../src/lib/program';
import { coachingFor } from '../src/lib/coach';

test('guides cover the entire library', () => {
  assert.equal(LIBRARY.length, 887);
  for (const e of LIBRARY) {
    const guide = coachingFor(e);
    for (const field of Object.values(guide)) assert.ok(field.length, e.id);
    assert.ok(guide.setup[0] !== 'Choose a stable starting position.', e.id);
    for (const step of e.steps) assert.ok([...guide.setup,...guide.cues].includes(step), e.id);
    if (e.id === 'Machine_Triceps_Extension') assert.doesNotMatch(guide.cues.join(' '), /behind your head/i);
  }
});

test('generation and swaps respect all 127 equipment combinations and exclusions', () => {
  for (let mask = 1; mask < 128; mask++) {
    const gear = GEAR.filter((_,i) => mask & (1 << i));
    const prefs = {avoid:['Barbell_Squat','Leg_Press'], favourites:['Leg_Press','Cable_Deadlifts']};
    const p = generateProgram({ daysPerWeek: 6, minutes: 90, gear, equipment:'full_gym', injuries:[], focus:['calves'], goal:'muscle', experience:'1_3y' },prefs);
    for (const day of p.days) {
      assert.ok(day.slots.length, gear.join(',')+day.name);
      for (const s of day.slots) {
        for (const id of [s.exerciseId,...alternativesFor(s.pattern,p.inputs,prefs)]) {
          assert.ok(!prefs.avoid.includes(id) && fitsGear(getExercise(id)!,gear),id);
        }
      }
    }
  }
});
