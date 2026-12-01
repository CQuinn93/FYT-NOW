// Exercise library: FYT's curated, runner-friendly picks plus the full free-exercise-db dataset
// (876 exercises, public domain, bundled — no network or API key needed). Both use the same
// muscle names, so "swap for the same muscle" works across them.

import type { ExercisePlan, Muscle } from './types';

export interface ExerciseInfo {
  name: string;
  muscle: Muscle;
  secondary?: Muscle[];
  equipment?: string;
  level?: string;
  category?: string;
  measure: 'reps' | 'time';
  perSide?: boolean;
  instructions?: string;
  tip?: string; // FYT's one-line coaching cue, shown apart from the step-by-step
  images?: string[]; // free-exercise-db paths, resolved with imageUrl()
  dbId?: string;
  source: 'fyt' | 'db';
}

/** Where exercise images come from (jsDelivr mirror of the pinned dataset commit). */
const DB_COMMIT = 'f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5';
export const imageUrl = (path: string) => `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@${DB_COMMIT}/exercises/${path}`;
export const EXERCISE_DATA_CREDIT = 'Exercise data & images: free-exercise-db (public domain)';

export const MUSCLES: { key: Muscle; label: string }[] = [
  { key: 'glutes', label: 'Glutes' },
  { key: 'quadriceps', label: 'Quads' },
  { key: 'hamstrings', label: 'Hamstrings' },
  { key: 'calves', label: 'Calves' },
  { key: 'abdominals', label: 'Core' },
  { key: 'abductors', label: 'Hip abductors' },
  { key: 'adductors', label: 'Hip adductors' },
  { key: 'lower_back', label: 'Lower back' },
  { key: 'shoulders', label: 'Shoulders' },
  { key: 'chest', label: 'Chest' },
  { key: 'lats', label: 'Lats' },
  { key: 'middle_back', label: 'Upper back' },
  { key: 'traps', label: 'Traps' },
  { key: 'biceps', label: 'Biceps' },
  { key: 'triceps', label: 'Triceps' },
  { key: 'forearms', label: 'Forearms' },
  { key: 'neck', label: 'Neck' },
];

export const muscleLabel = (m: Muscle) => MUSCLES.find((x) => x.key === m)?.label ?? m.replace('_', ' ');

const x = (name: string, muscle: Muscle, equipment: string, measure: 'reps' | 'time' = 'reps', perSide = false, instructions?: string): ExerciseInfo => ({
  name,
  muscle,
  equipment,
  measure,
  perSide,
  instructions,
  source: 'fyt',
});

export const LIBRARY: ExerciseInfo[] = [
  // Glutes
  x('Glute bridge', 'glutes', 'bodyweight', 'reps', false, 'Feet flat, drive through heels, squeeze glutes at the top for a second.'),
  x('Single-leg glute bridge', 'glutes', 'bodyweight', 'reps', true),
  x('Hip thrust', 'glutes', 'barbell', 'reps', false, 'Upper back on a bench, bar over hips. Ribs down, full lockout.'),
  x('Dumbbell hip thrust', 'glutes', 'dumbbell'),
  x('Step-up', 'glutes', 'dumbbell', 'reps', true, 'Whole foot on the box, push through the heel, control the way down.'),
  x('Bulgarian split squat', 'glutes', 'dumbbell', 'reps', true),
  x('Cable kickback', 'glutes', 'cable machine', 'reps', true),
  x('Frog pump', 'glutes', 'bodyweight'),
  // Quads
  x('Goblet squat', 'quadriceps', 'dumbbell', 'reps', false, 'Hold the weight at your chest, sit between your heels, chest tall.'),
  x('Bodyweight squat', 'quadriceps', 'bodyweight'),
  x('Back squat', 'quadriceps', 'barbell'),
  x('Front squat', 'quadriceps', 'barbell'),
  x('Leg press', 'quadriceps', 'leg press machine'),
  x('Reverse lunge', 'quadriceps', 'dumbbell', 'reps', true, 'Step back, lower the back knee towards the floor, push up through the front foot.'),
  x('Walking lunge', 'quadriceps', 'dumbbell', 'reps', true),
  x('Split squat', 'quadriceps', 'bodyweight', 'reps', true),
  x('Wall sit', 'quadriceps', 'bodyweight', 'time'),
  x('Leg extension', 'quadriceps', 'leg extension machine'),
  // Hamstrings
  x('Romanian deadlift', 'hamstrings', 'barbell', 'reps', false, 'Soft knees, push hips back, bar close to legs. Stop when your back wants to round.'),
  x('Single-leg Romanian deadlift', 'hamstrings', 'dumbbell', 'reps', true),
  x('Nordic hamstring curl', 'hamstrings', 'bodyweight'),
  x('Lying leg curl', 'hamstrings', 'leg curl machine'),
  x('Stability ball hamstring curl', 'hamstrings', 'stability ball'),
  x('Good morning', 'hamstrings', 'barbell'),
  x('Kettlebell swing', 'hamstrings', 'kettlebell'),
  // Calves
  x('Standing calf raise', 'calves', 'bodyweight', 'reps', false, 'Full range: heels below the step, up onto the big toe, slow down.'),
  x('Calf raise on a step', 'calves', 'bodyweight'),
  x('Single-leg calf raise', 'calves', 'bodyweight', 'reps', true),
  x('Single-leg calf raise (bent knee)', 'calves', 'dumbbell', 'reps', true, 'Knee slightly bent to target the soleus — key for runners.'),
  x('Seated calf raise', 'calves', 'calf raise machine'),
  x('Pogo hops', 'calves', 'bodyweight', 'time'),
  // Core
  x('Plank', 'abdominals', 'bodyweight', 'time', false, 'Elbows under shoulders, squeeze glutes, ribs down. Breathe.'),
  x('Side plank', 'abdominals', 'bodyweight', 'time', true),
  x('Dead bug', 'abdominals', 'bodyweight', 'reps', false, 'Low back pressed into the floor, extend opposite arm and leg slowly.'),
  x('Bird dog', 'abdominals', 'bodyweight', 'reps', true),
  x('Pallof press', 'abdominals', 'cable machine', 'reps', true),
  x('Hanging knee raise', 'abdominals', 'pull-up bar'),
  x('Ab wheel rollout', 'abdominals', 'ab wheel'),
  x('Hollow hold', 'abdominals', 'bodyweight', 'time'),
  // Hips
  x('Banded lateral walk', 'abductors', 'resistance band', 'reps', true, 'Band above knees, half squat, small steps — keep tension the whole time.'),
  x('Clamshell', 'abductors', 'resistance band', 'reps', true),
  x('Side-lying leg raise', 'abductors', 'bodyweight', 'reps', true),
  x('Copenhagen plank', 'adductors', 'bench', 'time', true),
  x('Cossack squat', 'adductors', 'bodyweight', 'reps', true),
  x('Adductor machine', 'adductors', 'adductor machine'),
  // Back & upper body
  x('Back extension', 'lower_back', 'hyperextension bench'),
  x('Superman hold', 'lower_back', 'bodyweight', 'time'),
  x('Push-up', 'chest', 'bodyweight'),
  x('Dumbbell bench press', 'chest', 'dumbbell'),
  x('Pull-up', 'lats', 'pull-up bar'),
  x('Lat pulldown', 'lats', 'lat pulldown machine'),
  x('Dumbbell row', 'middle_back', 'dumbbell', 'reps', true),
  x('Seated cable row', 'middle_back', 'cable machine'),
  x('Face pull', 'traps', 'cable machine'),
  x('Dumbbell shrug', 'traps', 'dumbbell'),
  x('Dumbbell curl', 'biceps', 'dumbbell'),
  x('Triceps dip', 'triceps', 'bench'),
  x('Farmer’s carry', 'forearms', 'dumbbell', 'time'),
];

// FYT picks that exist in free-exercise-db, so they get its images and step-by-step instructions.
const DB_LINK: Record<string, string> = {
  'Glute bridge': 'Butt_Lift_Bridge',
  'Single-leg glute bridge': 'Single_Leg_Glute_Bridge',
  'Hip thrust': 'Barbell_Hip_Thrust',
  'Step-up': 'Dumbbell_Step_Ups',
  'Bulgarian split squat': 'Split_Squat_with_Dumbbells',
  'Cable kickback': 'One-Legged_Cable_Kickback',
  'Goblet squat': 'Goblet_Squat',
  'Bodyweight squat': 'Bodyweight_Squat',
  'Back squat': 'Barbell_Squat',
  'Front squat': 'Front_Barbell_Squat',
  'Leg press': 'Leg_Press',
  'Reverse lunge': 'Dumbbell_Rear_Lunge',
  'Walking lunge': 'Bodyweight_Walking_Lunge',
  'Split squat': 'Split_Squat_with_Dumbbells',
  'Leg extension': 'Leg_Extensions',
  'Romanian deadlift': 'Romanian_Deadlift',
  'Nordic hamstring curl': 'Natural_Glute_Ham_Raise',
  'Lying leg curl': 'Lying_Leg_Curls',
  'Stability ball hamstring curl': 'Ball_Leg_Curl',
  'Good morning': 'Good_Morning',
  'Kettlebell swing': 'One-Arm_Kettlebell_Swings',
  'Standing calf raise': 'Standing_Dumbbell_Calf_Raise',
  'Calf raise on a step': 'Calf_Raise_On_A_Dumbbell',
  'Seated calf raise': 'Seated_Calf_Raise',
  Plank: 'Plank',
  'Side plank': 'Side_Bridge',
  'Dead bug': 'Dead_Bug',
  'Pallof press': 'Pallof_Press',
  'Hanging knee raise': 'Hanging_Leg_Raise',
  'Ab wheel rollout': 'Ab_Roller',
  'Banded lateral walk': 'Monster_Walk',
  'Adductor machine': 'Thigh_Adductor',
  'Back extension': 'Hyperextensions_Back_Extensions',
  'Superman hold': 'Superman',
  'Push-up': 'Pushups',
  'Dumbbell bench press': 'Dumbbell_Bench_Press',
  'Pull-up': 'Pullups',
  'Lat pulldown': 'Wide-Grip_Lat_Pulldown',
  'Dumbbell row': 'One-Arm_Dumbbell_Row',
  'Seated cable row': 'Seated_Cable_Rows',
  'Face pull': 'Face_Pull',
  'Dumbbell shrug': 'Dumbbell_Shrug',
  'Dumbbell curl': 'Dumbbell_Bicep_Curl',
  'Triceps dip': 'Bench_Dips',
  'Farmer’s carry': 'Farmers_Walk',
};

type DbRow = [string, string, Muscle, Muscle[], string | null, string | null, string | null, string[], number];
const TIMED = /plank|hold|carry|farmers? walk|wall sit|\bhang\b|stretch|isometric/i;

// The dataset (~700 KB) is only parsed the first time something needs it.
let db: { all: ExerciseInfo[]; byId: Map<string, ExerciseInfo> } | null = null;
function loadDb() {
  if (db) return db;
  const raw = require('../data/exercise-db.json') as { exercises: DbRow[] };
  const all = raw.exercises.map(([id, name, muscle, secondary, equipment, level, category, steps, imgs]): ExerciseInfo => ({
    dbId: id,
    name,
    muscle,
    secondary,
    equipment: equipment ?? undefined,
    level: level ?? undefined,
    category: category ?? undefined,
    measure: category === 'stretching' || TIMED.test(name) ? 'time' : 'reps',
    instructions: steps.join('\n'),
    images: Array.from({ length: imgs }, (_, i) => `${id}/${i}.jpg`),
    source: 'db',
  }));
  db = { all, byId: new Map(all.map((e) => [e.dbId!, e])) };
  return db;
}

/** A curated FYT exercise, with images/instructions borrowed from its dataset twin. */
function withDb(e: ExerciseInfo): ExerciseInfo {
  const id = DB_LINK[e.name];
  const twin = id ? loadDb().byId.get(id) : undefined;
  if (!twin) return e;
  return { ...e, dbId: id, images: twin.images, secondary: twin.secondary, level: twin.level, instructions: twin.instructions, tip: e.instructions };
}

/** Curated exercise by name without loading the dataset (images follow the `${id}/n.jpg` scheme). */
export function fytExercise(name: string): ExerciseInfo | undefined {
  const e = LIBRARY.find((x) => x.name === name);
  if (!e) return undefined;
  const id = DB_LINK[name];
  return id ? { ...e, dbId: id, images: [`${id}/0.jpg`, `${id}/1.jpg`] } : e;
}

/** Full details (dataset instructions, muscles, level) for an exercise in a workout. */
export function exerciseDetails(e: Pick<ExercisePlan, 'name' | 'dbId'>): ExerciseInfo | undefined {
  if (e.dbId) {
    const twin = loadDb().byId.get(e.dbId);
    const fyt = LIBRARY.find((x) => x.name === e.name);
    if (twin) return fyt ? { ...twin, ...fyt, dbId: e.dbId, images: twin.images, secondary: twin.secondary, level: twin.level, instructions: twin.instructions, tip: fyt.instructions } : twin;
  }
  return findExercise(e.name);
}

export function findExercise(name: string): ExerciseInfo | undefined {
  const fyt = LIBRARY.find((e) => e.name === name);
  if (fyt) return withDb(fyt);
  return loadDb().all.find((e) => e.name === name);
}

const LEVEL_RANK: Record<string, number> = { beginner: 0, intermediate: 1, expert: 2 };
const CATEGORY_RANK: Record<string, number> = { strength: 0, plyometrics: 1, powerlifting: 2, stretching: 3 };

/**
 * Search everything. FYT's runner-friendly picks come first, then the dataset (strength first,
 * easiest first). `limit` keeps the list fast to render; users narrow it with search.
 */
export function searchLibrary(muscle: Muscle | null, query: string, limit = 80): { picks: ExerciseInfo[]; more: ExerciseInfo[]; total: number } {
  const q = query.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const match = (e: ExerciseInfo) => (!muscle || e.muscle === muscle) && words.every((w) => e.name.toLowerCase().includes(w) || (e.equipment ?? '').toLowerCase().includes(w));
  const picks = LIBRARY.filter(match).map(withDb);
  const taken = new Set(picks.flatMap((e) => [e.name.toLowerCase(), e.dbId]));
  const rest = loadDb()
    .all.filter((e) => match(e) && !taken.has(e.dbId) && !taken.has(e.name.toLowerCase()))
    .sort((a, b) => (CATEGORY_RANK[a.category ?? ''] ?? 9) - (CATEGORY_RANK[b.category ?? ''] ?? 9) || (LEVEL_RANK[a.level ?? ''] ?? 9) - (LEVEL_RANK[b.level ?? ''] ?? 9) || a.name.localeCompare(b.name));
  return { picks, more: rest.slice(0, limit), total: picks.length + rest.length };
}

let keySeq = 0;
export const newWorkoutId = () => `wk-${Date.now().toString(36)}-${(keySeq++).toString(36)}`;
export const newExerciseKey = () => `ex-${Date.now().toString(36)}-${(keySeq++).toString(36)}`;

/** Build a workout entry from a library/API exercise, keeping the old targets when swapping. */
export function toPlan(info: ExerciseInfo, base?: Pick<ExercisePlan, 'sets' | 'target' | 'measure' | 'key'>): ExercisePlan {
  const measure = info.measure;
  const sameMeasure = base && base.measure === measure;
  return {
    key: base?.key ?? newExerciseKey(),
    name: info.name,
    muscle: info.muscle,
    equipment: info.equipment,
    measure,
    perSide: info.perSide,
    instructions: info.instructions,
    images: info.images,
    dbId: info.dbId,
    sets: base?.sets ?? 3,
    target: sameMeasure ? base!.target : measure === 'time' ? 30 : 10,
  };
}

export function formatTarget(e: Pick<ExercisePlan, 'sets' | 'target' | 'measure' | 'perSide'>) {
  return `${e.sets} × ${e.target}${e.measure === 'time' ? ' s' : ''}${e.perSide ? ' / side' : ''}`;
}
