// App state: a single React context backed by on-device storage.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { todayISO } from './dates';
import { hashString, planDay, SLOTS } from './mealPlanner';
import { dailyTargets, roundMacros, sumMacros } from './nutrition';
import { generatePlan, sessionsOn } from './plan';
import { storage } from './storage';
import type { DayLog, Meal, MealSlot, Profile, SlotEntry, Week } from './types';

interface Store {
  ready: boolean;
  profile: Profile | null;
  plan: Week[];
  logs: Record<string, DayLog>;
  customMeals: Meal[];
  apiKey: string | null;
  saveProfile(p: Profile): Promise<void>;
  updateDay(date: string, fn: (d: DayLog) => DayLog): void;
  addCustomMeal(m: Meal): void;
  deleteCustomMeal(id: string): void;
  setApiKey(k: string | null): Promise<void>;
  reset(): Promise<void>;
  reload(): Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function emptyDay(date: string): DayLog {
  return { date, steps: null, slots: {}, extras: [], completed: [], planSeed: hashString(date) };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [logs, setLogs] = useState<Record<string, DayLog>>({});
  const [customMeals, setCustomMeals] = useState<Meal[]>([]);
  const [apiKey, setKey] = useState<string | null>(null);
  const loaded = useRef(false);

  const reload = useCallback(async () => {
    const [p, l, c, k] = await Promise.all([storage.loadProfile(), storage.loadLogs(), storage.loadCustomMeals(), storage.getApiKey()]);
    setProfile(p);
    setLogs(l);
    setCustomMeals(c);
    setKey(k);
    loaded.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Persist on change (after initial load).
  useEffect(() => {
    if (loaded.current) storage.saveLogs(logs);
  }, [logs]);
  useEffect(() => {
    if (loaded.current) storage.saveCustomMeals(customMeals);
  }, [customMeals]);

  const plan = useMemo(() => (profile ? generatePlan(profile) : []), [profile]);

  const value: Store = {
    ready,
    profile,
    plan,
    logs,
    customMeals,
    apiKey,
    async saveProfile(p) {
      setProfile(p);
      await storage.saveProfile(p);
    },
    updateDay(date, fn) {
      setLogs((prev) => ({ ...prev, [date]: fn(prev[date] ?? emptyDay(date)) }));
    },
    addCustomMeal(m) {
      setCustomMeals((prev) => [{ ...m, source: 'custom' }, ...prev.filter((x) => x.id !== m.id)]);
    },
    deleteCustomMeal(id) {
      setCustomMeals((prev) => prev.filter((m) => m.id !== id));
    },
    async setApiKey(k) {
      await storage.setApiKey(k);
      setKey(k);
    },
    async reset() {
      await storage.wipe();
      setLogs({});
      setCustomMeals([]);
      setProfile(null);
    },
    reload,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

/** Everything a screen needs for one calendar day. */
export function useDay(date: string = todayISO()) {
  const store = useStore();
  const { profile, plan, logs } = store;
  const log = logs[date] ?? emptyDay(date);
  const sessions = useMemo(() => sessionsOn(plan, date), [plan, date]);

  return useMemo(() => {
    if (!profile) return null;
    const targets = dailyTargets(profile, sessions, log.steps);
    const suggested = planDay(profile, targets, log.planSeed);
    const slots = {} as Record<MealSlot, SlotEntry>;
    for (const s of SLOTS) slots[s] = log.slots[s] ?? { meal: suggested[s], eaten: false, replaced: false };
    const eatenMeals = [...SLOTS.filter((s) => slots[s].eaten).map((s) => slots[s].meal), ...log.extras];
    const consumed = roundMacros(sumMacros(eatenMeals.map((m) => m.totals)));
    const plannedTotals = roundMacros(sumMacros(SLOTS.map((s) => slots[s].meal.totals)));
    return { date, log, sessions, targets, slots, consumed, plannedTotals };
  }, [profile, sessions, log, date]);
}
