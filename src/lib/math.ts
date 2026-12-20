import { uiLocale } from './i18n';
import type { Units, WorkSet } from './types';

export const LB_PER_KG = 2.20462;

export function toDisplay(kg: number, units: Units): number {
  return units === 'kg' ? kg : kg * LB_PER_KG;
}
export function fromDisplay(value: number, units: Units): number {
  return units === 'kg' ? value : value / LB_PER_KG;
}
export function fmtWeight(kg: number | undefined, units: Units, withUnit = true): string {
  if (kg == null || Number.isNaN(kg)) return '–';
  const v = toDisplay(kg, units);
  const r = Math.round(v * 10) / 10;
  const s = Number.isInteger(r) ? String(r) : r.toFixed(1);
  return withUnit ? `${s} ${units}` : s;
}
export function fmtVolume(kg: number, units: Units): string {
  const v = toDisplay(kg, units);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M ${units}`;
  if (v >= 10_000) return `${(v / 1000).toFixed(1)}k ${units}`;
  return `${Math.round(v).toLocaleString(uiLocale())} ${units}`;
}
export function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return r ? `${m}:${String(r).padStart(2, '0')}` : `${m} min`;
  return `${r}s`;
}
export function fmtClock(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Estimated one-rep max. Epley for higher reps, Brzycki for low reps; adjusts for RIR/RPE when given. */
export function e1rm(weightKg: number, reps: number, rir?: number): number {
  if (!weightKg || !reps || reps <= 0) return 0;
  const effReps = reps + (rir ?? 0);
  if (effReps === 1) return weightKg;
  if (effReps <= 10) return weightKg * (36 / (37 - effReps)); // Brzycki
  return weightKg * (1 + effReps / 30); // Epley
}

export function rirOf(set: WorkSet): number | undefined {
  if (set.rir != null) return set.rir;
  if (set.rpe != null) return Math.max(0, 10 - set.rpe);
  return undefined;
}

/** Weight for a target rep count at a given RIR, from a 1RM. */
export function weightFor(oneRm: number, reps: number, rir = 0) {
  const r = reps + rir;
  if (r <= 1) return oneRm;
  if (r <= 10) return oneRm * ((37 - r) / 36);
  return oneRm / (1 + r / 30);
}

export function roundTo(value: number, step: number) {
  return Math.round(value / step) * step;
}

/** Plates needed per side for a barbell load. Returns plates (display units) and leftover. */
export function platesPerSide(totalDisplay: number, barDisplay: number, plates: number[]) {
  let side = (totalDisplay - barDisplay) / 2;
  const used: number[] = [];
  if (side <= 0) return { used, leftover: 0 };
  for (const p of [...plates].sort((a, b) => b - a)) {
    while (side >= p - 1e-6) {
      used.push(p);
      side -= p;
    }
  }
  return { used, leftover: Math.round(side * 2 * 100) / 100 };
}

/** Warm-up ramp toward a working weight (kg). */
export function warmupSets(workKg: number, barKg: number, step: number) {
  if (workKg <= barKg * 1.2) return [] as { weightKg: number; reps: number }[];
  const ramps: [number, number][] = [
    [0, 10],
    [0.4, 5],
    [0.6, 3],
    [0.8, 2],
    [0.9, 1],
  ];
  const out: { weightKg: number; reps: number }[] = [];
  for (const [pct, reps] of ramps) {
    const w = pct === 0 ? barKg : Math.max(barKg, roundTo(workKg * pct, step));
    if (out.length && w <= out[out.length - 1].weightKg) continue;
    if (w >= workKg) break;
    out.push({ weightKg: w, reps });
  }
  return out;
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

export function dayKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function startOfWeek(ts: number) {
  const d = new Date(ts);
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}
