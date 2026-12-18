import { getExercise } from './exercises';
import { fmtWeight, weightFor } from './math';
import { snap } from './progression';
import { BODY_SHARE, factorFor, oneRmForScore, REFERENCE, type Body, type MuscleRank } from './standards';
import type { Units } from './types';

/** Plain-language target for the next division, e.g. "Gold II: Barbell Squat 120 kg × 5". */
export function nextStep(r: MuscleRank, body: Body, units: Units): string | null {
  if (r.score >= 7) return null;
  const target = r.tier === 'Ascendant' ? r.score + 0.2 : (Math.floor(r.score * 3 + 1e-9) + 1) / 3;
  const refNeeded = oneRmForScore(target, r.muscle, body);
  const liftId = r.bestLift?.exerciseId ?? REFERENCE[r.muscle].lift;
  const ex = getExercise(liftId);
  if (!ex) return null;
  const f = factorFor(ex, r.muscle);
  if (!f) return null;
  const e1 = refNeeded * f.factor;
  let w = weightFor(e1, 5);
  const share = BODY_SHARE[liftId];
  if (share) w -= body.bodyweightKg * share;
  const label = r.nextLabel ?? 'next level';
  if (share && w <= 0) {
    const reps = Math.max(1, Math.round(30 * (e1 / (body.bodyweightKg * share) - 1)));
    return `${label}: ${ex.name} for ${reps} reps`;
  }
  return `${label}: ${ex.name} ${fmtWeight(snap(w, ex, units), units)}${share ? ' added' : ''} × 5`;
}

