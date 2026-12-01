// On-device persistence. Everything lives on the phone (AsyncStorage → iOS app sandbox;
// localStorage on the web companion). The AI key goes into the iOS Keychain via SecureStore.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { CheckIn, DayLog, HealthSettings, Meal, NotificationSettings, Profile, SessionChange, WorkoutLog, WorkoutTemplate } from './types';

const K = {
  profile: 'fyt.profile.v1',
  logs: 'fyt.logs.v1',
  customMeals: 'fyt.customMeals.v1',
  apiKey: 'fyt.anthropicKey',
  checkIns: 'fyt.checkIns.v1',
  health: 'fyt.health.v1',
  changes: 'fyt.sessionChanges.v1',
  notify: 'fyt.notify.v1',
  workoutLogs: 'fyt.workoutLogs.v1',
  customWorkouts: 'fyt.customWorkouts.v1',
  workoutPrefs: 'fyt.workoutPrefs.v1',
};

export interface WorkoutPrefs {
  /** Custom workout used for every strength session the user hasn't edited individually. */
  defaultTemplateId?: string;
}

export const DEFAULT_NOTIFY: NotificationSettings = { enabled: false, workoutTime: '07:30', eveningNudge: true, checkIns: true };

async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
const setJSON = (key: string, v: unknown) => AsyncStorage.setItem(key, JSON.stringify(v));

export const storage = {
  loadProfile: () => getJSON<Profile | null>(K.profile, null),
  saveProfile: (p: Profile) => setJSON(K.profile, p),
  loadLogs: () => getJSON<Record<string, DayLog>>(K.logs, {}),
  saveLogs: (l: Record<string, DayLog>) => setJSON(K.logs, l),
  loadCustomMeals: () => getJSON<Meal[]>(K.customMeals, []),
  saveCustomMeals: (m: Meal[]) => setJSON(K.customMeals, m),
  loadCheckIns: () => getJSON<CheckIn[]>(K.checkIns, []),
  saveCheckIns: (c: CheckIn[]) => setJSON(K.checkIns, c),
  loadHealth: () => getJSON<HealthSettings>(K.health, { connected: false }),
  saveHealth: (h: HealthSettings) => setJSON(K.health, h),
  loadChanges: () => getJSON<Record<string, SessionChange>>(K.changes, {}),
  saveChanges: (c: Record<string, SessionChange>) => setJSON(K.changes, c),
  loadNotify: async () => ({ ...DEFAULT_NOTIFY, ...(await getJSON<Partial<NotificationSettings>>(K.notify, {})) }),
  saveNotify: (n: NotificationSettings) => setJSON(K.notify, n),
  loadWorkoutLogs: () => getJSON<Record<string, WorkoutLog>>(K.workoutLogs, {}),
  saveWorkoutLogs: (w: Record<string, WorkoutLog>) => setJSON(K.workoutLogs, w),
  loadCustomWorkouts: () => getJSON<WorkoutTemplate[]>(K.customWorkouts, []),
  saveCustomWorkouts: (w: WorkoutTemplate[]) => setJSON(K.customWorkouts, w),
  loadWorkoutPrefs: () => getJSON<WorkoutPrefs>(K.workoutPrefs, {}),
  saveWorkoutPrefs: (w: WorkoutPrefs) => setJSON(K.workoutPrefs, w),


  async getApiKey(): Promise<string | null> {
    if (Platform.OS === 'web') return AsyncStorage.getItem(K.apiKey);
    return SecureStore.getItemAsync(K.apiKey);
  },
  async setApiKey(v: string | null) {
    if (Platform.OS === 'web') return v ? AsyncStorage.setItem(K.apiKey, v) : AsyncStorage.removeItem(K.apiKey);
    return v ? SecureStore.setItemAsync(K.apiKey, v) : SecureStore.deleteItemAsync(K.apiKey);
  },

  async exportAll(): Promise<string> {
    const [profile, logs, customMeals, checkIns, workoutLogs, customWorkouts] = await Promise.all([this.loadProfile(), this.loadLogs(), this.loadCustomMeals(), this.loadCheckIns(), this.loadWorkoutLogs(), this.loadCustomWorkouts()]);
    // Photos stay on the device; the backup keeps check-in dates, weights and notes.
    const checkInData = checkIns.map(({ photos: _photos, ...rest }) => rest);
    return JSON.stringify({ app: 'fyt', version: 1, exportedAt: new Date().toISOString(), profile, logs, customMeals, checkIns: checkInData, workoutLogs, customWorkouts });
  },
  async importAll(json: string) {
    const data = JSON.parse(json);
    if (data?.app !== 'fyt' || !data.profile) throw new Error('Not a FYT backup');
    await Promise.all([
      this.saveProfile(data.profile),
      this.saveLogs(data.logs ?? {}),
      this.saveCustomMeals(data.customMeals ?? []),
      ...(data.workoutLogs ? [this.saveWorkoutLogs(data.workoutLogs)] : []),
      ...(data.customWorkouts ? [this.saveCustomWorkouts(data.customWorkouts)] : []),
    ]);
  },
  async wipe() {
    await AsyncStorage.multiRemove([K.profile, K.logs, K.customMeals, K.checkIns, K.health, K.changes, K.notify, K.workoutLogs, K.customWorkouts, K.workoutPrefs]);
  },
};
