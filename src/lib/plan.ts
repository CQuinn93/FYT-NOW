// Couch → Marathon plan generator.
//
// Four phases, entered according to the runner's starting ability:
//   1. Foundation  (couch → 5K, run/walk intervals)       9 weeks
//   2. Build 10K   (5K → 10K)                             7 weeks
//   3. Half        (10K → 21.1K)                         10 weeks
//   4. Marathon    (21.1K → 42.2K incl. 3-week taper)    18 weeks
// Every 4th-ish week is a cut-back week. Each phase ends with a milestone test.
// Long runs never jump more than ~10–15% week on week.

import { addDays, todayISO, weekday } from './dates';
import { sessionKcal } from './nutrition';
import { fytExercise } from './exercises';
import type { Ability, ExercisePlan, Muscle, Profile, Segment, Session, SessionChange, SessionKind, Week, Weekday } from './types';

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
// Each entry: name, muscle, sets, target (reps or seconds), measure, per side.
type Ex = [string, Muscle, number, number, ('reps' | 'time')?, boolean?];
const build = (prefix: string, list: Ex[]): ExercisePlan[] =>
  list.map(([name, muscle, sets, target, measure = 'reps', perSide = false], i) => {
    const info = fytExercise(name);
    return { key: `${prefix}${i}`, name, muscle, sets, target, measure, perSide, equipment: info?.equipment, instructions: info?.instructions, images: info?.images, dbId: info?.dbId };
  });

const GYM_A = build('a', [
  ['Goblet squat', 'quadriceps', 3, 10],
  ['Reverse lunge', 'quadriceps', 3, 8, 'reps', true],
  ['Glute bridge', 'glutes', 3, 12],
  ['Standing calf raise', 'calves', 3, 15],
  ['Plank', 'abdominals', 3, 40, 'time'],
]);
const GYM_B = build('b', [
  ['Romanian deadlift', 'hamstrings', 3, 8],
  ['Step-up', 'glutes', 3, 10, 'reps', true],
  ['Single-leg calf raise (bent knee)', 'calves', 3, 12, 'reps', true],
  ['Banded lateral walk', 'abductors', 3, 12, 'reps', true],
  ['Side plank', 'abdominals', 3, 30, 'time', true],
  ['Dead bug', 'abdominals', 3, 10],
]);
const GYM_BODYWEIGHT = build('w', [
  ['Bodyweight squat', 'quadriceps', 3, 12],
  ['Glute bridge', 'glutes', 3, 12],
  ['Calf raise on a step', 'calves', 3, 15],
  ['Bird dog', 'abdominals', 3, 8, 'reps', true],
  ['Plank', 'abdominals', 3, 30, 'time'],
]);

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
    exercises: light ? ex.map((e) => ({ ...e, sets: Math.min(e.sets, 2) })) : ex,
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

/** Plans can start on any day; by default, today. */
export function defaultPlanStart(): string {
  return todayISO();
}

export function generatePlan(p: Profile): Week[] {
  const entry = ENTRY[p.ability];
  const weeks: Week[] = [];
  let weekNo = 0;
  const runDays = [...p.runDays].sort((a, b) => a - b) as Weekday[];
  const longDay = runDays.includes(p.longRunDay) ? p.longRunDay : runDays[runDays.length - 1];
  const otherDays = runDays.filter((d) => d !== longDay);
  const gymDays = pickGymDays(runDays, longDay, p.gymPerWeek);
  const startWd = weekday(p.planStart);
  const n = runDays.length;

  for (let pi = entry.phase; pi < PHASES.length; pi++) {
    const ph = PHASES[pi];
    const startW = pi === entry.phase ? entry.week : 1;
    for (let w = startW; w <= ph.weeks; w++) {
      weekNo++;
      const startDate = addDays(p.planStart, (weekNo - 1) * 7);
      // Plan weeks are 7-day blocks from the start date (which can be any weekday);
      // each session lands on the user's chosen weekday inside its block.
      const dateFor = (d: Weekday) => addDays(startDate, (d - startWd + 7) % 7);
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

/** Sessions scheduled for a day (cancelled ones excluded). */
export function sessionsOn(plan: Week[], date: string): Session[] {
  return plan.flatMap((w) => w.sessions.filter((s) => s.date === date && s.status !== 'skipped'));
}

/**
 * Apply the user's moves/cancellations to the generated plan, then adapt what follows:
 * if a long run was cancelled, next week's long run is held at the same distance so
 * the runner doesn't jump two steps at once.
 */
export function applyChanges(plan: Week[], changes: Record<string, SessionChange>): Week[] {
  if (!Object.keys(changes).length) return plan;
  const out = plan.map((w) => {
    const sessions = w.sessions
      .map((s): Session => {
        const c = changes[s.id];
        if (!c) return s;
        if (c.type === 'skipped') return { ...s, status: 'skipped' };
        return c.to ? { ...s, date: c.to, originalDate: s.date, status: 'moved' } : s;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    return { ...w, sessions };
  });
  for (let i = 0; i < out.length - 1; i++) {
    const skippedLong = out[i].sessions.find((s) => s.kind === 'long' && s.status === 'skipped');
    if (!skippedLong?.distanceKm) continue;
    const next = out[i + 1];
    next.sessions = next.sessions.map((s) => {
      if (s.kind !== 'long' || !s.distanceKm || s.distanceKm <= skippedLong.distanceKm!) return s;
      const f = skippedLong.distanceKm! / s.distanceKm;
      const km = skippedLong.distanceKm!;
      return {
        ...s,
        distanceKm: km,
        title: `Long run ${km} km`,
        minutes: Math.round(s.minutes * f),
        estKcal: Math.round(s.estKcal * f),
        segments: s.segments?.map((g) => ({ ...g, seconds: Math.round(g.seconds * f) })),
        adjustedNote: `Held at ${km} km because last week’s long run was cancelled — no jumping ahead.`,
      };
    });
  }
  for (const w of out) w.totalKm = Math.round(w.sessions.filter((s) => s.status !== 'skipped').reduce((a, s) => a + (s.distanceKm ?? 0), 0) * 10) / 10;
  return out;
}

export const allSessions = (plan: Week[]) => plan.flatMap((w) => w.sessions);

/**
 * Days a session can be moved to: later days of the same plan week (from today), skipping
 * days that already have a run when moving a run (and days with strength when moving strength).
 */
export function rescheduleOptions(plan: Week[], session: Session, today: string): { date: string; note: string }[] {
  const week = plan.find((w) => w.week === session.week);
  if (!week) return [];
  const end = addDays(week.startDate, 6);
  const opts: { date: string; note: string }[] = [];
  for (let d = today > week.startDate ? today : week.startDate; d <= end; d = addDays(d, 1)) {
    if (d === session.date) continue;
    const there = week.sessions.filter((s) => s.date === d && s.status !== 'skipped' && s.id !== session.id);
    const isGym = session.kind === 'gym';
    if (there.some((s) => (s.kind === 'gym') === isGym)) continue;
    opts.push({ date: d, note: there.length ? `With ${there[0].title.toLowerCase()}` : 'Free day' });
  }
  return opts;
}

/** Planned sessions that have passed without being done, cancelled or moved forward. */
export function missedSessions(plan: Week[], completed: Set<string>, today: string, lookbackDays = 7): Session[] {
  const from = addDays(today, -lookbackDays);
  return allSessions(plan).filter((s) => s.date < today && s.date >= from && s.status !== 'skipped' && !completed.has(s.id));
}

export function weekFor(plan: Week[], date: string): Week | undefined {
  return plan.find((w) => date >= w.startDate && date < addDays(w.startDate, 7));
}

export function raceDate(plan: Week[]): string | undefined {
  const last = plan[plan.length - 1];
  return last?.sessions.find((s) => s.kind === 'race')?.date;
}

export const KIND_COLOR: Record<SessionKind, string> = {
  // Brand palette: greens for aerobic work, white/greys for intensity and strength.
  runwalk: '#86EFAC',
  easy: '#22C55E',
  recovery: '#737373',
  long: '#16A34A',
  tempo: '#D4D4D4',
  intervals: '#FAFAFA',
  test: '#22C55E',
  race: '#22C55E',
  gym: '#A3A3A3',
};
