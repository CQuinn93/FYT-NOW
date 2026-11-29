// Couch → Marathon plan generator.
//
// Four phases, entered according to the runner's starting ability:
//   1. Foundation  (couch → 5K, run/walk intervals)       9 weeks
//   2. Build 10K   (5K → 10K)                             7 weeks
//   3. Half        (10K → 21.1K)                         10 weeks
//   4. Marathon    (21.1K → 42.2K incl. 3-week taper)    18 weeks
// Every 4th-ish week is a cut-back week. Each phase ends with a milestone test.
// Long runs never jump more than ~10–15% week on week.

import { addDays, nextMonday, todayISO, weekday } from './dates';
import { sessionKcal } from './nutrition';
import type { Ability, Profile, Segment, Session, SessionKind, Week, Weekday } from './types';

interface PhaseDef {
  key: string;
  name: string;
  weeks: number;
  paceMinPerKm: number; // easy pace assumed for duration estimates
}

export const PHASES: PhaseDef[] = [
  { key: 'foundation', name: 'Foundation', weeks: 9, paceMinPerKm: 7.5 },
  { key: 'build10k', name: 'Build to 10K', weeks: 7, paceMinPerKm: 6.9 },
  { key: 'half', name: 'Half Marathon', weeks: 10, paceMinPerKm: 6.4 },
  { key: 'marathon', name: 'Marathon', weeks: 18, paceMinPerKm: 6.1 },
];

const ENTRY: Record<Ability, { phase: number; week: number }> = {
  couch: { phase: 0, week: 1 },
  run_walk: { phase: 0, week: 4 },
  run_5k: { phase: 1, week: 1 },
  run_10k: { phase: 2, week: 1 },
  run_half: { phase: 3, week: 1 },
};

// ---- Foundation run/walk table -------------------------------------------------------------
// [repeats, runSeconds, walkSeconds]  (5 min warm-up walk + 5 min cool-down walk added)
const FOUNDATION: { reps: number; run: number; walk: number; focus: string }[] = [
  { reps: 8, run: 60, walk: 90, focus: 'Get moving: 1-minute jogs' },
  { reps: 6, run: 90, walk: 120, focus: 'Stretching the jogs to 90 seconds' },
  { reps: 5, run: 150, walk: 120, focus: 'Two and a half minutes at a time' },
  { reps: 4, run: 240, walk: 120, focus: 'Four-minute runs' },
  { reps: 3, run: 420, walk: 120, focus: 'Seven-minute runs' },
  { reps: 2, run: 720, walk: 120, focus: 'Twelve-minute blocks' },
  { reps: 1, run: 20 * 60, walk: 0, focus: 'First 20 minutes non-stop' },
  { reps: 1, run: 25 * 60, walk: 0, focus: '25 minutes continuous' },
  { reps: 1, run: 30 * 60, walk: 0, focus: 'Milestone: run 5K' },
];

// ---- Long-run progressions (km) for distance phases ---------------------------------------
const LONG_RUNS: Record<string, number[]> = {
  build10k: [5.5, 6.5, 7.5, 6, 8.5, 9.5, 10],
  half: [11, 12, 14, 11, 15, 16, 18, 14, 19, 21.1],
  marathon: [16, 18, 20, 16, 22, 24, 26, 20, 27, 29, 30, 24, 31, 32, 28, 24, 16, 42.2],
};

const PHASE_FOCUS: Record<string, string[]> = {
  build10k: ['Aerobic base', 'Introduce tempo', 'Build', 'Cut-back', 'Build', 'Peak', 'Milestone: 10K'],
  half: ['Bridge to double digits', 'Build', 'Build', 'Cut-back', 'Threshold focus', 'Build', 'Peak long run', 'Cut-back', 'Sharpen', 'Milestone: Half marathon'],
  marathon: [
    'Settle in', 'Build', 'Build', 'Cut-back', 'Volume', 'Volume', 'Marathon-pace work', 'Cut-back',
    'Volume', 'Volume', 'Big week', 'Cut-back', 'Peak block', 'Peak long run', 'Peak block',
    'Taper begins', 'Taper', 'RACE WEEK',
  ],
};

// ---- Strength templates (runner-specific injury prevention) -------------------------------
const GYM_A = [
  { name: 'Goblet squat', sets: '3 × 10' },
  { name: 'Reverse lunge', sets: '3 × 8 / leg' },
  { name: 'Glute bridge (single-leg when easy)', sets: '3 × 12' },
  { name: 'Standing calf raise', sets: '3 × 15' },
  { name: 'Plank', sets: '3 × 40 s' },
];
const GYM_B = [
  { name: 'Romanian deadlift', sets: '3 × 8' },
  { name: 'Step-up', sets: '3 × 10 / leg' },
  { name: 'Single-leg calf raise (bent knee)', sets: '3 × 12 / leg' },
  { name: 'Banded lateral walk', sets: '3 × 12 / side' },
  { name: 'Side plank', sets: '3 × 30 s / side' },
  { name: 'Dead bug', sets: '3 × 10' },
];
const GYM_BODYWEIGHT = [
  { name: 'Bodyweight squat', sets: '3 × 12' },
  { name: 'Glute bridge', sets: '3 × 12' },
  { name: 'Calf raise on a step', sets: '3 × 15' },
  { name: 'Bird dog', sets: '3 × 8 / side' },
  { name: 'Plank', sets: '3 × 30 s' },
];

// ---- Builders -------------------------------------------------------------------------------

type Draft = Omit<Session, 'estKcal' | 'id'>;

function seg(label: string, seconds: number, intensity: Segment['intensity']): Segment {
  return { label, seconds: Math.round(seconds), intensity };
}

function runWalkSession(base: Pick<Draft, 'date' | 'week' | 'phase'>, fw: (typeof FOUNDATION)[number], isMilestone: boolean): Draft {
  const segments: Segment[] = [seg('Warm-up walk', 300, 'walk')];
  for (let i = 0; i < fw.reps; i++) {
    segments.push(seg(`Run ${fw.reps > 1 ? `${i + 1}/${fw.reps}` : ''}`.trim(), fw.run, 'easy'));
    if (fw.walk && i < fw.reps - 1) segments.push(seg('Walk', fw.walk, 'walk'));
  }
  segments.push(seg('Cool-down walk', 300, 'walk'));
  const minutes = Math.round(segments.reduce((a, s) => a + s.seconds, 0) / 60);
  const runMin = (fw.run * fw.reps) / 60;
  return {
    ...base,
    kind: isMilestone ? 'test' : 'runwalk',
    title: isMilestone ? '5K milestone' : fw.walk ? `Run/walk ${fw.reps} × ${fw.run / 60 >= 1 ? `${+(fw.run / 60).toFixed(1)} min` : `${fw.run}s`}` : `${runMin} min continuous run`,
    description: fw.walk
      ? `Brisk 5-min walk, then ${fw.reps} rounds of ${fmt(fw.run)} easy jogging and ${fmt(fw.walk)} walking. Conversational pace — you should be able to talk.`
      : isMilestone
        ? 'Run 5K (or 30 minutes) without stopping. Go easy for the first half. This is your first big milestone!'
        : `Brisk 5-min walk, then ${runMin} minutes of easy running without walk breaks. Slow down as much as you need to keep going.`,
    minutes,
    segments,
  };
}

function fmt(sec: number) {
  return sec >= 60 ? `${+(sec / 60).toFixed(1)} min` : `${sec} s`;
}

function distanceSession(
  base: Pick<Draft, 'date' | 'week' | 'phase'>,
  kind: SessionKind,
  km: number,
  pace: number,
  extra?: { title?: string; description?: string },
): Draft {
  km = Math.round(km * 10) / 10;
  const easySec = (k: number) => k * pace * 60;
  let segments: Segment[];
  let title: string;
  let description: string;
  switch (kind) {
    case 'tempo': {
      const tempoKm = Math.max(1.5, Math.round(km * 0.45 * 2) / 2);
      const wu = (km - tempoKm) / 2;
      segments = [seg('Warm-up', easySec(wu), 'easy'), seg('Tempo', tempoKm * (pace - 0.9) * 60, 'steady'), seg('Cool-down', easySec(wu), 'easy')];
      title = `Tempo ${km} km`;
      description = `Easy warm-up, then ${tempoKm} km at "comfortably hard" pace (you can speak in short phrases), then easy cool-down.`;
      break;
    }
    case 'intervals': {
      const reps = Math.min(10, Math.max(4, Math.round(km)));
      segments = [seg('Warm-up', 600, 'easy')];
      for (let i = 0; i < reps; i++) {
        segments.push(seg(`Fast ${i + 1}/${reps}`, 90, 'hard'));
        if (i < reps - 1) segments.push(seg('Jog recovery', 90, 'easy'));
      }
      segments.push(seg('Cool-down', 600, 'easy'));
      title = `Intervals ${reps} × 90 s`;
      description = `10 min easy, then ${reps} × 90 seconds fast (not a sprint — controlled 5K effort) with 90 s jog recoveries, 10 min easy.`;
      break;
    }
    case 'long':
      segments = [seg('Long run', easySec(km) * 1.04, 'easy')];
      title = `Long run ${km} km`;
      description = km >= 18
        ? `Easy, steady long run. Take fuel every 40–45 minutes (gel/chews) and water. Practise your race-day nutrition.`
        : `Easy long run — slower than you think. Building endurance is the goal, not speed.`;
      break;
    case 'recovery':
      segments = [seg('Recovery jog', easySec(km) * 1.08, 'easy')];
      title = `Recovery ${km} km`;
      description = 'Very easy. Shorter stride, relaxed shoulders. If in doubt, go slower.';
      break;
    case 'test':
    case 'race':
      segments = [seg(kind === 'race' ? 'Race' : 'Time trial', km * (pace - 0.5) * 60, 'hard')];
      title = extra?.title ?? `${km} km`;
      description = extra?.description ?? '';
      break;
    default:
      segments = [seg('Easy run', easySec(km), 'easy')];
      title = `Easy ${km} km`;
      description = 'Conversational pace. Finish with 4 × 20 s relaxed strides if you feel good.';
  }
  const minutes = Math.round(segments.reduce((a, s) => a + s.seconds, 0) / 60);
  return { ...base, kind, title: extra?.title ?? title, description: extra?.description ?? description, distanceKm: km, minutes, segments };
}

function gymSession(base: Pick<Draft, 'date' | 'week' | 'phase'>, variant: 'A' | 'B' | 'BW', light: boolean): Draft {
  const ex = variant === 'BW' ? GYM_BODYWEIGHT : variant === 'A' ? GYM_A : GYM_B;
  return {
    ...base,
    kind: 'gym',
    title: variant === 'BW' ? 'Strength (bodyweight)' : `Runner strength ${variant}${light ? ' — light' : ''}`,
    description: light
      ? 'Taper week: 2 sets each, moderate weight. Keep the movement, lose the fatigue.'
      : 'Strong hips, glutes and calves = fewer injuries. Leave 2 reps in the tank on every set.',
    minutes: variant === 'BW' ? 25 : light ? 25 : 40,
    exercises: light ? ex.map((e) => ({ ...e, sets: e.sets.replace(/^3/, '2') })) : ex,
  };
}

/** Choose gym days: prefer non-run days, never the day before the long run. */
function pickGymDays(runDays: Weekday[], longRunDay: Weekday, n: number): Weekday[] {
  if (n === 0) return [];
  const before = ((longRunDay + 6) % 7) as Weekday;
  const all: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
  const free = all.filter((d) => !runDays.includes(d) && d !== before && d !== longRunDay);
  const pool = free.length >= n ? free : [...free, ...runDays.filter((d) => d !== longRunDay && d !== before)];
  // spread them out: pick evenly
  if (n === 1) return [pool[Math.floor(pool.length / 2)] ?? 2];
  return [pool[0], pool[pool.length - 1]].filter((d, i, a) => d !== undefined && a.indexOf(d) === i) as Weekday[];
}

export function defaultPlanStart(): string {
  const t = todayISO();
  return weekday(t) <= 2 ? addDays(t, -weekday(t)) : nextMonday(t);
}

export function generatePlan(p: Profile): Week[] {
  const entry = ENTRY[p.ability];
  const weeks: Week[] = [];
  let weekNo = 0;
  const runDays = [...p.runDays].sort((a, b) => a - b) as Weekday[];
  const longDay = runDays.includes(p.longRunDay) ? p.longRunDay : runDays[runDays.length - 1];
  const otherDays = runDays.filter((d) => d !== longDay);
  const gymDays = pickGymDays(runDays, longDay, p.gymPerWeek);
  const n = runDays.length;

  for (let pi = entry.phase; pi < PHASES.length; pi++) {
    const ph = PHASES[pi];
    const startW = pi === entry.phase ? entry.week : 1;
    for (let w = startW; w <= ph.weeks; w++) {
      weekNo++;
      const startDate = addDays(p.planStart, (weekNo - 1) * 7);
      const dateFor = (d: Weekday) => addDays(startDate, d);
      const drafts: Draft[] = [];
      let focus = '';
      let cutback = false;
      const base = (d: Weekday) => ({ date: dateFor(d), week: weekNo, phase: ph.name });

      if (ph.key === 'foundation') {
        const fw = FOUNDATION[w - 1];
        focus = fw.focus;
        for (const d of runDays) drafts.push(runWalkSession(base(d), fw, w === ph.weeks && d === longDay));
      } else {
        const longs = LONG_RUNS[ph.key];
        const longKm = longs[w - 1];
        const prev = w > 1 ? longs[w - 2] : longKm;
        cutback = longKm < prev && w !== ph.weeks;
        focus = PHASE_FOCUS[ph.key][w - 1];
        const isFinal = w === ph.weeks;
        const isTaper = ph.key === 'marathon' && w >= 16;
        const easyKm = Math.min(13, Math.max(4, (isFinal ? prev : longKm) * (ph.key === 'marathon' ? 0.4 : 0.5)));
        const qualityKind: SessionKind = w % 2 === 0 ? 'intervals' : 'tempo';
        const pattern: SessionKind[] =
          n <= 3 ? ['easy', 'quality' as SessionKind] : n === 4 ? ['easy', 'quality' as SessionKind, 'recovery'] : ['easy', 'quality' as SessionKind, 'easy', 'recovery'];

        otherDays.forEach((d, i) => {
          let kind = pattern[i] ?? 'easy';
          if (kind === ('quality' as SessionKind)) kind = cutback || isFinal || w === 1 ? 'easy' : qualityKind;
          let km = kind === 'recovery' ? easyKm * 0.7 : kind === 'tempo' ? easyKm * 1.15 : easyKm;
          if (isFinal || isTaper) km *= 0.7;
          drafts.push(distanceSession(base(d), kind, km, ph.paceMinPerKm));
        });

        if (isFinal) {
          const label = ph.key === 'build10k' ? '10K milestone' : ph.key === 'half' ? 'Half marathon milestone' : 'MARATHON DAY';
          drafts.push(
            distanceSession(base(longDay), ph.key === 'marathon' ? 'race' : 'test', longKm, ph.paceMinPerKm, {
              title: label,
              description:
                ph.key === 'marathon'
                  ? '42.2 km. Start slower than goal pace, fuel every 30–40 min from the start, and enjoy every step — you went from the couch to here.'
                  : `Run ${longKm} km at a strong, even effort. This sets your paces for the next phase. Celebrate afterwards!`,
            }),
          );
        } else {
          drafts.push(distanceSession(base(longDay), 'long', longKm, ph.paceMinPerKm));
        }
      }

      // Strength: bodyweight in Foundation, gym templates after. Lighter in taper, none race week.
      const raceWeek = ph.key === 'marathon' && w === ph.weeks;
      if (!raceWeek) {
        const taper = ph.key === 'marathon' && w >= 16;
        gymDays.slice(0, taper ? 1 : gymDays.length).forEach((d, i) => {
          const variant = ph.key === 'foundation' ? 'BW' : i % 2 === 0 ? 'A' : 'B';
          drafts.push(gymSession(base(d), variant, taper || cutback));
        });
      }

      const sessions: Session[] = drafts
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((d, i) => ({ ...d, id: `${d.date}-${d.kind}-${i}`, estKcal: sessionKcal(d, p.weightKg) }));
      const totalKm = Math.round(sessions.reduce((a, s) => a + (s.distanceKm ?? 0), 0) * 10) / 10;
      weeks.push({ week: weekNo, phase: ph.name, startDate, focus, totalKm, cutback, sessions });
    }
  }
  return weeks;
}

export function sessionsOn(plan: Week[], date: string): Session[] {
  for (const w of plan) for (const s of w.sessions) if (s.date === date) return w.sessions.filter((x) => x.date === date);
  return [];
}

export function weekFor(plan: Week[], date: string): Week | undefined {
  return plan.find((w) => date >= w.startDate && date < addDays(w.startDate, 7));
}

export function raceDate(plan: Week[]): string | undefined {
  const last = plan[plan.length - 1];
  return last?.sessions.find((s) => s.kind === 'race')?.date;
}

export const KIND_COLOR: Record<SessionKind, string> = {
  runwalk: '#7CE0A3',
  easy: '#7CE0A3',
  recovery: '#9BB5C9',
  long: '#5DB8FF',
  tempo: '#FFB547',
  intervals: '#FF6B6B',
  test: '#C6F432',
  race: '#C6F432',
  gym: '#B98CFF',
};
