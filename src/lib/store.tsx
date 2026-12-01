// App state: a single React context backed by on-device storage.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { todayISO } from './dates';
import { hashString, planDay, SLOTS } from './mealPlanner';
import { dailyTargets, roundMacros, sumMacros } from './nutrition';
import { applyChanges, generatePlan, sessionsOn } from './plan';
import { DEFAULT_NOTIFY, storage, type WorkoutPrefs } from './storage';
import { deletePhoto } from './photos';
import type { CheckIn, DayLog, ExercisePlan, HealthSettings, Meal, MealSlot, NotificationSettings, Profile, Session, SessionChange, SlotEntry, Week, WorkoutLog, WorkoutTemplate } from './types';

interface Store {
  ready: boolean;
  profile: Profile | null;
  plan: Week[];
  logs: Record<string, DayLog>;
  customMeals: Meal[];
  apiKey: string | null;
  checkIns: CheckIn[]; // oldest first
  health: HealthSettings;
  saveCheckIn(c: CheckIn): void;
  deleteCheckIn(id: string): void;
  setHealth(h: HealthSettings): Promise<void>;
  changes: Record<string, SessionChange>;
  /** Move or cancel a session; `null` restores it to the original plan. */
  changeSession(id: string, change: SessionChange | null): void;
  notify: NotificationSettings;
  setNotify(n: NotificationSettings): Promise<void>;
  workoutLogs: Record<string, WorkoutLog>;
  saveWorkoutLog(sessionId: string, log: WorkoutLog | null): void;
  customWorkouts: WorkoutTemplate[];
  saveCustomWorkout(t: WorkoutTemplate): void;
  deleteCustomWorkout(id: string): void;
  workoutPrefs: WorkoutPrefs;
  setWorkoutPrefs(p: WorkoutPrefs): void;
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
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [health, setHealthState] = useState<HealthSettings>({ connected: false });
  const [changes, setChanges] = useState<Record<string, SessionChange>>({});
  const [notify, setNotifyState] = useState<NotificationSettings>(DEFAULT_NOTIFY);
  const [workoutLogs, setWorkoutLogs] = useState<Record<string, WorkoutLog>>({});
  const [customWorkouts, setCustomWorkouts] = useState<WorkoutTemplate[]>([]);
  const [workoutPrefs, setWorkoutPrefsState] = useState<WorkoutPrefs>({});
  const loaded = useRef(false);

  const reload = useCallback(async () => {
    const [p, l, c, k, ci, h, ch, n] = await Promise.all([
      storage.loadProfile(),
      storage.loadLogs(),
      storage.loadCustomMeals(),
      storage.getApiKey(),
      storage.loadCheckIns(),
      storage.loadHealth(),
      storage.loadChanges(),
      storage.loadNotify(),
    ]);
    const [wl, cw, wp] = await Promise.all([storage.loadWorkoutLogs(), storage.loadCustomWorkouts(), storage.loadWorkoutPrefs()]);
    setWorkoutLogs(wl);
    setCustomWorkouts(cw);
    setWorkoutPrefsState(wp);
    setProfile(p);
    setLogs(l);
    setCustomMeals(c);
    setKey(k);
    setCheckIns(ci);
    setHealthState(h);
    setChanges(ch);
    setNotifyState(n);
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
  useEffect(() => {
    if (loaded.current) storage.saveCheckIns(checkIns);
  }, [checkIns]);
  useEffect(() => {
    if (loaded.current) storage.saveChanges(changes);
  }, [changes]);
  useEffect(() => {
    if (loaded.current) storage.saveWorkoutLogs(workoutLogs);
  }, [workoutLogs]);
  useEffect(() => {
    if (loaded.current) storage.saveCustomWorkouts(customWorkouts);
  }, [customWorkouts]);
  useEffect(() => {
    if (loaded.current) storage.saveWorkoutPrefs(workoutPrefs);
  }, [workoutPrefs]);

  const basePlan = useMemo(() => (profile ? generatePlan(profile) : []), [profile]);
  const plan = useMemo(() => applyChanges(basePlan, changes), [basePlan, changes]);

  const value: Store = {
    ready,
    profile,
    plan,
    logs,
    customMeals,
    apiKey,
    checkIns,
    health,
    saveCheckIn(c) {
      // Clean up photos that were replaced (retakes).
      const old = checkIns.find((x) => x.id === c.id);
      const keep = Object.values(c.photos);
      if (old) for (const ref of Object.values(old.photos)) if (ref && !keep.includes(ref)) deletePhoto(ref);
      setCheckIns((prev) => [...prev.filter((x) => x.id !== c.id), c].sort((x, y) => x.date.localeCompare(y.date)));
    },
    deleteCheckIn(id) {
      const old = checkIns.find((x) => x.id === id);
      if (old) for (const ref of Object.values(old.photos)) if (ref) deletePhoto(ref);
      setCheckIns((prev) => prev.filter((x) => x.id !== id));
    },
    changes,
    changeSession(id, change) {
      setChanges((prev) => {
        const next = { ...prev };
        if (change) next[id] = change;
        else delete next[id];
        return next;
      });
    },
    workoutLogs,
    saveWorkoutLog(sessionId, log) {
      setWorkoutLogs((prev) => {
        const next = { ...prev };
        if (log) next[sessionId] = log;
        else delete next[sessionId];
        return next;
      });
    },
    customWorkouts,
    saveCustomWorkout(t) {
      setCustomWorkouts((prev) => [...prev.filter((x) => x.id !== t.id), t].sort((a, b) => a.name.localeCompare(b.name)));
    },
    deleteCustomWorkout(id) {
      setCustomWorkouts((prev) => prev.filter((x) => x.id !== id));
      if (workoutPrefs.defaultTemplateId === id) setWorkoutPrefsState({ ...workoutPrefs, defaultTemplateId: undefined });
    },
    workoutPrefs,
    setWorkoutPrefs: setWorkoutPrefsState,
    notify,
    async setNotify(n) {
      setNotifyState(n);
      await storage.saveNotify(n);
    },
    async setHealth(h) {
      setHealthState(h);
      await storage.saveHealth(h);
    },
    async saveProfile(p) {
      // A new start date means a new set of sessions: earlier moves/cancellations no longer apply.
      if (profile && p.planStart !== profile.planStart) setChanges({});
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
      for (const c of checkIns) for (const ref of Object.values(c.photos)) if (ref) deletePhoto(ref);
      await storage.wipe();
      setCheckIns([]);
      setHealthState({ connected: false });
      setChanges({});
      setNotifyState(DEFAULT_NOTIFY);
      setWorkoutLogs({});
      setCustomWorkouts([]);
      setWorkoutPrefsState({});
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

/**
 * The exercises a strength session will actually use: the user's edits for that session,
 * else their default custom workout, else the plan's template.
 */
export function effectiveExercises(session: Session, logs: Record<string, WorkoutLog>, templates: WorkoutTemplate[], prefs: WorkoutPrefs): { exercises: ExercisePlan[]; source: 'edited' | 'template' | 'plan'; templateName?: string } {
  const log = logs[session.id];
  if (log) return { exercises: log.exercises, source: 'edited', templateName: templates.find((t) => t.id === log.templateId)?.name };
  const t = prefs.defaultTemplateId ? templates.find((x) => x.id === prefs.defaultTemplateId) : undefined;
  if (t) return { exercises: t.exercises, source: 'template', templateName: t.name };
  return { exercises: session.exercises ?? [], source: 'plan' };
}

/** Most recent logged sets for an exercise (by name), for "last time" hints. */
export function lastSetsFor(name: string, logs: Record<string, WorkoutLog>, excludeSessionId?: string): { weight: string; value: string }[] | null {
  let best: { at: string; sets: { weight: string; value: string }[] } | null = null;
  for (const [id, log] of Object.entries(logs)) {
    if (id === excludeSessionId) continue;
    const ex = log.exercises.find((e) => e.name === name);
    const sets = ex && log.sets[ex.key]?.filter((s) => s.done);
    if (sets?.length && (!best || log.updatedAt > best.at)) best = { at: log.updatedAt, sets };
  }
  return best?.sets ?? null;
}
