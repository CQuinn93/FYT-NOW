// Energy + macro engine.
//
// Daily target = baseline (BMR + light daily living + thermic effect of food)
//              + compulsory steps (default 8,000; more if the user logs more)
//              + that day's planned/completed workout
//              ± goal adjustment
//
// We deliberately use a LOW activity multiplier for the baseline (sedentary minus walking)
// because walking is counted explicitly via steps — this avoids double counting.

import type { DailyTargets, Profile, Session } from './types';

/** Mifflin–St Jeor */
export function bmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return Math.round(p.sex === 'male' ? base + 5 : base - 161);
}

/** Stride-length aware walking cost. ~0.5 kcal per kg per km walked. */
export function stepsKcal(steps: number, p: Pick<Profile, 'heightCm' | 'weightKg' | 'sex'>): number {
  const strideM = (p.heightCm / 100) * (p.sex === 'male' ? 0.415 : 0.413);
  const km = (steps * strideM) / 1000;
  return Math.round(km * p.weightKg * 0.5);
}

/** kcal = MET × kg × hours */
export function metKcal(met: number, minutes: number, weightKg: number): number {
  return Math.round(met * weightKg * (minutes / 60));
}

/** Running costs ~1 kcal per kg per km regardless of pace. */
export function runKcal(km: number, weightKg: number): number {
  return Math.round(km * weightKg * 1.0);
}

export function sessionKcal(s: Omit<Session, 'estKcal' | 'id'>, weightKg: number): number {
  if (s.kind === 'gym') return metKcal(5, s.minutes, weightKg);
  if (s.segments && s.segments.length && !s.distanceKm) {
    // run/walk session: sum by intensity
    const metFor = { walk: 3.5, easy: 8.5, steady: 9.5, hard: 11, rest: 1.5 } as const;
    return s.segments.reduce((sum, seg) => sum + metKcal(metFor[seg.intensity], seg.seconds / 60, weightKg), 0);
  }
  return runKcal(s.distanceKm ?? 0, weightKg);
}

export function goalAdjust(goal: Profile['goal'], maintenance: number): number {
  if (goal === 'lose') return -Math.min(500, Math.round(maintenance * 0.15));
  if (goal === 'gain') return Math.min(400, Math.round(maintenance * 0.1));
  return 0;
}

export function dailyTargets(p: Profile, sessions: Session[], loggedSteps: number | null): DailyTargets {
  const b = bmr(p);
  // Sedentary living excluding walking (~+10%) and thermic effect of food (~10%).
  const baseline = Math.round(b * 1.1 * 1.1);
  // Steps: compulsory minimum always counts; logged steps above it add more.
  const steps = Math.max(p.dailyStepGoal, loggedSteps ?? 0);
  const sKcal = stepsKcal(steps, p);
  const workoutKcal = sessions.reduce((sum, s) => sum + s.estKcal, 0);
  const maintenance = baseline + sKcal + workoutKcal;
  // Never diet hard on long-run / race days: halve the deficit when workout is big.
  let adj = goalAdjust(p.goal, maintenance);
  if (adj < 0 && workoutKcal > 900) adj = Math.round(adj / 2);
  const kcal = Math.round(maintenance + adj);

  // Protein: 1.6 g/kg (2.0 when cutting to protect muscle).
  const protein = Math.round(p.weightKg * (p.goal === 'lose' ? 2.0 : 1.6));
  // Fat: 25% of energy, but never below 0.8 g/kg.
  const fat = Math.round(Math.max((kcal * 0.25) / 9, p.weightKg * 0.8));
  // Carbs fill the rest — they scale up automatically on big training days.
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));

  return { kcal, protein, carbs, fat, bmr: b, baseline, stepsKcal: sKcal, workoutKcal, goalAdjust: adj, steps };
}

export function sumMacros<T extends { kcal: number; protein: number; carbs: number; fat: number }>(items: T[]) {
  return items.reduce(
    (a, i) => ({
      kcal: a.kcal + i.kcal,
      protein: a.protein + i.protein,
      carbs: a.carbs + i.carbs,
      fat: a.fat + i.fat,
    }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

export function roundMacros<T extends { kcal: number; protein: number; carbs: number; fat: number }>(m: T): T {
  return { ...m, kcal: Math.round(m.kcal), protein: Math.round(m.protein), carbs: Math.round(m.carbs), fat: Math.round(m.fat) };
}

export const kgToLb = (kg: number) => kg * 2.20462;
export const lbToKg = (lb: number) => lb / 2.20462;
export const cmToFtIn = (cm: number) => {
  const totalIn = cm / 2.54;
  return { ft: Math.floor(totalIn / 12), inch: Math.round(totalIn % 12) };
};
export const ftInToCm = (ft: number, inch: number) => (ft * 12 + inch) * 2.54;
