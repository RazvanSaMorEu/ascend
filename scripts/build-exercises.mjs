// Builds src/data/exercises.json from free-exercise-db (public domain, github.com/yuhonas/free-exercise-db).
// Usage: node scripts/build-exercises.mjs <path to exercises.json>
import fs from 'node:fs';

const src = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const GROUP = {
  chest: 'chest', lats: 'back', 'middle back': 'back', 'lower back': 'back', traps: 'back',
  shoulders: 'shoulders', neck: 'shoulders', biceps: 'biceps', triceps: 'triceps', forearms: 'forearms',
  quadriceps: 'quads', adductors: 'quads', hamstrings: 'hamstrings', glutes: 'glutes', abductors: 'glutes',
  calves: 'calves', abdominals: 'core',
};
const EQUIP = {
  'body only': 'bodyweight', barbell: 'barbell', 'e-z curl bar': 'barbell', dumbbell: 'dumbbell', cable: 'cable',
  machine: 'machine', kettlebells: 'kettlebell', bands: 'band', 'medicine ball': 'other', 'exercise ball': 'other',
  'foam roll': 'other', other: 'other',
};
const timed = /plank|hold|wall sit|hang\b|isometric/i;
const out = src.map((e) => {
  const groups = [...new Set(e.primaryMuscles.map((m) => GROUP[m]).filter(Boolean))];
  const secondary = [...new Set(e.secondaryMuscles.map((m) => GROUP[m]).filter(Boolean))].filter((g) => !groups.includes(g));
  const equipment = EQUIP[e.equipment ?? 'other'] ?? 'other';
  let load = 'weight';
  if (e.category === 'cardio') load = 'cardio';
  else if (e.category === 'stretching' || timed.test(e.name)) load = 'timed';
  else if (equipment === 'bodyweight') load = 'bodyweight';
  return {
    id: e.id,
    name: e.name,
    muscle: groups[0] ?? 'core',
    secondary,
    equipment,
    load,
    category: e.category,
    mechanic: e.mechanic ?? null,
    level: e.level,
    images: e.images,
    steps: e.instructions,
  };
});
fs.writeFileSync(new URL('../src/data/exercises.json', import.meta.url), JSON.stringify(out));
console.log('wrote', out.length, 'exercises');
