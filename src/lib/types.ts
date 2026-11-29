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
  exercises?: { name: string; sets: string }[];
  estKcal: number;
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
