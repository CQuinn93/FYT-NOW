import { addDays, daysBetween } from './dates';
import type { CheckIn, Pose } from './types';

export const POSES: { key: Pose; label: string; tip: string }[] = [
  { key: 'front', label: 'Front', tip: 'Face the camera, arms relaxed by your sides.' },
  { key: 'side', label: 'Side', tip: 'Turn 90° to your right, stand tall.' },
  { key: 'back', label: 'Back', tip: 'Face away from the camera, arms relaxed.' },
];

/** Plan week a date falls in. 0 = before the plan starts (starting photos). */
export function planWeekOf(planStart: string, iso: string): number {
  const d = daysBetween(planStart, iso);
  return d < 0 ? 0 : Math.floor(d / 7) + 1;
}

/** Monday the next check-in becomes due. */
export function nextCheckInDate(planStart: string, iso: string): string {
  const w = planWeekOf(planStart, iso);
  return addDays(planStart, w * 7);
}

export function checkInForWeek(checkIns: CheckIn[], week: number): CheckIn | undefined {
  return checkIns.find((c) => c.week === week);
}

export function weekLabel(week: number) {
  return week === 0 ? 'Start' : `Week ${week}`;
}

export const newCheckInId = () => `ci-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
