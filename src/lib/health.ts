// Apple Health (HealthKit) integration — read-only.
//
// HealthKit is iPhone-only and needs a development/production build: Expo Go and the web
// companion don't include the native module, so every call here is guarded and the app
// falls back to manual entry there.

import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import { addDays, fromISO, todayISO } from './dates';

type HK = typeof import('@kingstinct/react-native-healthkit');

// Loaded lazily: importing the module where the native side is missing (Expo Go) would throw.
let hk: HK | null | undefined;
function lib(): HK | null {
  if (hk !== undefined) return hk;
  hk = null;
  if (Platform.OS !== 'ios' || Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return hk;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    hk = require('@kingstinct/react-native-healthkit') as HK;
  } catch {
    hk = null;
  }
  return hk;
}

const READ = [
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
  'HKQuantityTypeIdentifierDistanceWalkingRunning',
  'HKQuantityTypeIdentifierRestingHeartRate',
  'HKQuantityTypeIdentifierHeartRateVariabilitySDNN',
  'HKQuantityTypeIdentifierVO2Max',
  'HKQuantityTypeIdentifierBodyMass',
  'HKQuantityTypeIdentifierBodyFatPercentage',
  'HKCategoryTypeIdentifierSleepAnalysis',
] as const;

/** True when this device/build can talk to Apple Health. */
export function healthAvailable(): boolean {
  const h = lib();
  if (!h) return false;
  try {
    return h.isHealthDataAvailable();
  } catch {
    return false;
  }
}

/** Shows Apple's permission sheet. HealthKit never reveals which read permissions were granted. */
export async function connectHealth(): Promise<boolean> {
  const h = lib();
  if (!h) return false;
  return h.requestAuthorization({ toRead: READ });
}

const dayRange = (iso: string) => ({ startDate: fromISO(iso), endDate: fromISO(addDays(iso, 1)) });

async function daySum(id: 'HKQuantityTypeIdentifierStepCount' | 'HKQuantityTypeIdentifierActiveEnergyBurned' | 'HKQuantityTypeIdentifierDistanceWalkingRunning', unit: string, iso: string) {
  const h = lib();
  if (!h) return null;
  try {
    // HealthKit's statistics query de-duplicates iPhone + Apple Watch samples for us.
    const r = await h.queryStatisticsForQuantity(id, ['cumulativeSum'], { filter: { date: dayRange(iso) }, unit: unit as never });
    return r.sumQuantity ? r.sumQuantity.quantity : null;
  } catch {
    return null;
  }
}

/** Total steps recorded for a calendar day, or null if unavailable. */
export async function stepsOn(iso: string): Promise<number | null> {
  const n = await daySum('HKQuantityTypeIdentifierStepCount', 'count', iso);
  return n === null ? null : Math.round(n);
}

export interface Reading {
  value: number;
  date: string; // ISO day of the sample
}

type Latest = 'HKQuantityTypeIdentifierRestingHeartRate' | 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN' | 'HKQuantityTypeIdentifierVO2Max' | 'HKQuantityTypeIdentifierBodyMass' | 'HKQuantityTypeIdentifierBodyFatPercentage';

async function latest(id: Latest, unit: string): Promise<Reading | null> {
  const h = lib();
  if (!h) return null;
  try {
    const s = await h.getMostRecentQuantitySample(id, unit as never);
    if (!s) return null;
    return { value: s.quantity, date: isoOf(new Date(s.startDate)) };
  } catch {
    return null;
  }
}

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Hours asleep last night (6pm yesterday → noon today), merging overlapping phone/watch samples. */
async function sleepLastNight(): Promise<number | null> {
  const h = lib();
  if (!h) return null;
  try {
    const today = fromISO(todayISO());
    const start = new Date(today);
    start.setHours(-6); // 18:00 the evening before
    const end = new Date(today);
    end.setHours(12);
    const samples = await h.queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', { limit: 0, filter: { date: { startDate: start, endDate: end } } });
    // 1 = asleep (unspecified), 3 = core, 4 = deep, 5 = REM. 0 = in bed, 2 = awake.
    const asleep = samples
      .filter((s) => [1, 3, 4, 5].includes(Number(s.value)))
      .map((s) => [new Date(s.startDate).getTime(), new Date(s.endDate).getTime()] as const)
      .sort((a, b) => a[0] - b[0]);
    if (!asleep.length) return null;
    let total = 0;
    let [cs, ce] = asleep[0];
    for (const [s, e] of asleep.slice(1)) {
      if (s <= ce) ce = Math.max(ce, e);
      else {
        total += ce - cs;
        [cs, ce] = [s, e];
      }
    }
    total += ce - cs;
    return total / 3_600_000;
  } catch {
    return null;
  }
}

export interface Vitals {
  steps: number | null;
  activeKcal: number | null;
  distanceKm: number | null;
  sleepHours: number | null;
  restingHr: Reading | null;
  hrv: Reading | null;
  vo2max: Reading | null;
  weightKg: Reading | null;
  bodyFatPct: Reading | null;
}

export async function readVitals(iso: string = todayISO()): Promise<Vitals> {
  const [steps, activeKcal, distanceKm, sleepHours, restingHr, hrv, vo2max, weightKg, bodyFat] = await Promise.all([
    stepsOn(iso),
    daySum('HKQuantityTypeIdentifierActiveEnergyBurned', 'kcal', iso),
    daySum('HKQuantityTypeIdentifierDistanceWalkingRunning', 'km', iso),
    sleepLastNight(),
    latest('HKQuantityTypeIdentifierRestingHeartRate', 'count/min'),
    latest('HKQuantityTypeIdentifierHeartRateVariabilitySDNN', 'ms'),
    latest('HKQuantityTypeIdentifierVO2Max', 'ml/(kg*min)'),
    latest('HKQuantityTypeIdentifierBodyMass', 'kg'),
    latest('HKQuantityTypeIdentifierBodyFatPercentage', '%'),
  ]);
  return {
    steps,
    activeKcal: activeKcal === null ? null : Math.round(activeKcal),
    distanceKm,
    sleepHours,
    restingHr,
    hrv,
    vo2max,
    weightKg,
    // HealthKit's '%' unit is a fraction (0.18 = 18%).
    bodyFatPct: bodyFat && bodyFat.value <= 1 ? { ...bodyFat, value: bodyFat.value * 100 } : bodyFat,
  };
}

/** Body-mass samples (kg) for the last `days` days, oldest first. */
export async function weightHistory(days = 180): Promise<Reading[]> {
  const h = lib();
  if (!h) return [];
  try {
    const start = fromISO(addDays(todayISO(), -days));
    const samples = await h.queryQuantitySamples('HKQuantityTypeIdentifierBodyMass', { limit: 0, unit: 'kg', ascending: true, filter: { date: { startDate: start } } });
    return samples.map((s) => ({ value: s.quantity, date: isoOf(new Date(s.startDate)) }));
  } catch {
    return [];
  }
}
