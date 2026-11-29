// On-device persistence. Everything lives on the phone (AsyncStorage → iOS app sandbox;
// localStorage on the web companion). The AI key goes into the iOS Keychain via SecureStore.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { DayLog, Meal, Profile } from './types';

const K = {
  profile: 'fyt.profile.v1',
  logs: 'fyt.logs.v1',
  customMeals: 'fyt.customMeals.v1',
  apiKey: 'fyt.anthropicKey',
};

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

  async getApiKey(): Promise<string | null> {
    if (Platform.OS === 'web') return AsyncStorage.getItem(K.apiKey);
    return SecureStore.getItemAsync(K.apiKey);
  },
  async setApiKey(v: string | null) {
    if (Platform.OS === 'web') return v ? AsyncStorage.setItem(K.apiKey, v) : AsyncStorage.removeItem(K.apiKey);
    return v ? SecureStore.setItemAsync(K.apiKey, v) : SecureStore.deleteItemAsync(K.apiKey);
  },

  async exportAll(): Promise<string> {
    const [profile, logs, customMeals] = await Promise.all([this.loadProfile(), this.loadLogs(), this.loadCustomMeals()]);
    return JSON.stringify({ app: 'fyt', version: 1, exportedAt: new Date().toISOString(), profile, logs, customMeals });
  },
  async importAll(json: string) {
    const data = JSON.parse(json);
    if (data?.app !== 'fyt' || !data.profile) throw new Error('Not a FYT backup');
    await Promise.all([this.saveProfile(data.profile), this.saveLogs(data.logs ?? {}), this.saveCustomMeals(data.customMeals ?? [])]);
  },
  async wipe() {
    await AsyncStorage.multiRemove([K.profile, K.logs, K.customMeals]);
  },
};
