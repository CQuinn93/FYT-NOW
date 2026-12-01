// Core domain types for FYT v0.1

export type Sex = 'male' | 'female';
export type Units = 'metric' | 'imperial';
export type Goal = 'lose' | 'maintain' | 'gain';

/** Where the runner is starting from. Drives which phase of the plan they enter. */
export type Ability =
  | 'couch' // can't run 1 minute yet
  | 'run_walk' // can jog a few minutes at a time
  | 'run_5k' // can run ~5K continuously
  | 'run_10k' // can run ~10K
  | 'run_half'; // has run a half marathon

export type DietFlag = 'vegetarian' | 'vegan' | 'glutenFree' | 'dairyFree';

/** 0 = Monday ... 6 = Sunday */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  units: Units;
  goal: Goal;
  ability: Ability;
  runDays: Weekday[]; // chosen training days (3–5)
  longRunDay: Weekday;
  gymPerWeek: 0 | 1 | 2;
  dailyStepGoal: number; // compulsory minimum, default 8000
  diet: DietFlag[];
  likedFoods: string[]; // food ids from foods.ts
  dislikedText: string; // free text, used by AI
  planStart: string; // ISO date (Monday) the plan begins
  createdAt: string;
}

export type SessionKind =
  | 'runwalk'
  | 'easy'
  | 'long'
  | 'tempo'
  | 'intervals'
  | 'recovery'
  | 'test'
  | 'race'
  | 'gym';

export interface Segment {
  label: string; // "Run", "Walk", "Warm up", "Tempo"...
  seconds: number;
  intensity: 'walk' | 'easy' | 'steady' | 'hard' | 'rest';
}

export interface Session {
  id: string; // `${date}-${kind}`
  date: string; // ISO yyyy-mm-dd
  week: number; // 1-based plan week
  phase: string;
  kind: SessionKind;
  title: string;
  description: string;
  distanceKm?: number;
  minutes: number;
  segments?: Segment[];
  exercises?: ExercisePlan[];
  estKcal: number;
  /** Set when the user rearranged or cancelled this session (see SessionChange). */
  status?: 'moved' | 'skipped';
  originalDate?: string;
  /** Why the plan adjusted this session automatically, e.g. a held long run. */
  adjustedNote?: string;
}

/** A user's change to one planned session. Keyed by session id. */
export interface SessionChange {
  type: 'moved' | 'skipped';
  to?: string; // new ISO date when moved (same plan week)
  at: string; // when the change was made
}

export interface NotificationSettings {
  enabled: boolean;
  workoutTime: string; // 'HH:MM' morning reminder on training days
  eveningNudge: boolean; // 19:30 reminder if the session isn't done yet
  checkIns: boolean; // weekly progress-photo reminder
}

export interface Week {
  week: number;
  phase: string;
  startDate: string;
  focus: string;
  totalKm: number;
  cutback: boolean;
  sessions: Session[];
}

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface MealItem extends Macros {
  name: string;
  quantity: string; // "150 g", "2 slices"
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface Meal {
  id: string;
  name: string;
  slot?: MealSlot;
  items: MealItem[];
  totals: Macros;
  source: 'planner' | 'ai' | 'custom' | 'local';
  note?: string;
}

export interface SlotEntry {
  meal: Meal;
  eaten: boolean;
  replaced: boolean; // true if user swapped out the suggestion
}

export interface DayLog {
  date: string;
  steps: number | null; // null = not logged; we assume the compulsory goal
  slots: Partial<Record<MealSlot, SlotEntry>>;
  extras: Meal[]; // ad-hoc additions eaten
  completed: string[]; // session ids completed
  planSeed: number;
}

export interface DailyTargets extends Macros {
  bmr: number;
  baseline: number; // BMR + daily living + TEF
  stepsKcal: number;
  workoutKcal: number;
  goalAdjust: number;
  steps: number;
}

/** Weekly progress check-in. Photos are stored on the device. */
export type Pose = 'front' | 'side' | 'back';

export interface CheckIn {
  id: string;
  date: string; // ISO yyyy-mm-dd the photos were taken
  week: number; // plan week (0 = starting photos taken before the plan begins)
  photos: Partial<Record<Pose, string>>; // photo refs, resolved with photoUri()
  weightKg?: number;
  note?: string;
}

export interface HealthSettings {
  connected: boolean; // user granted Apple Health access in FYT
  connectedAt?: string;
}

/** Muscle groups, matching free-exercise-db (spaces replaced with underscores). */
export type Muscle =
  | 'abdominals'
  | 'abductors'
  | 'adductors'
  | 'biceps'
  | 'calves'
  | 'chest'
  | 'forearms'
  | 'glutes'
  | 'hamstrings'
  | 'lats'
  | 'lower_back'
  | 'middle_back'
  | 'neck'
  | 'shoulders'
  | 'quadriceps'
  | 'traps'
  | 'triceps';

/** One exercise in a workout, with its target. */
export interface ExercisePlan {
  key: string; // unique within its workout (survives swaps so logged sets stay attached)
  name: string;
  muscle: Muscle;
  equipment?: string;
  sets: number;
  target: number; // reps, or seconds when measure = 'time'
  measure: 'reps' | 'time';
  perSide?: boolean;
  instructions?: string;
  images?: string[]; // free-exercise-db image paths
  dbId?: string;
}

/** What the user typed for one set. Strings so inputs can be empty/partial. */
export interface SetEntry {
  weight: string; // kg (or lb for imperial users); blank for bodyweight
  value: string; // reps or seconds done
  done: boolean;
}

/** The user's version of a strength session: edited exercises + logged sets. */
export interface WorkoutLog {
  exercises: ExercisePlan[];
  sets: Record<string, SetEntry[]>; // by ExercisePlan.key
  templateId?: string;
  updatedAt: string;
}

/** A user-created workout that can replace the planned strength sessions. */
export interface WorkoutTemplate {
  id: string;
  name: string;
  exercises: ExercisePlan[];
  createdAt: string;
  updatedAt: string;
}
