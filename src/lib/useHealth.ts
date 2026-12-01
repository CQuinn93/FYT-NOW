// React glue for Apple Health: keeps the day logs' step counts in sync and loads vitals.

import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { addDays, todayISO } from './dates';
import { connectHealth, healthAvailable, readVitals, stepsOn, weightHistory, type Reading, type Vitals } from './health';
import { useStore } from './store';

/**
 * Pull today's (and yesterday's final) step count from Apple Health into the day logs.
 * With `auto` it also syncs on mount, on connect and whenever the app returns to the foreground.
 */
export function useHealthSync({ auto = true }: { auto?: boolean } = {}) {
  const { health, logs, updateDay } = useStore();
  // The store hands out fresh functions each render; refs keep `sync` stable so it only
  // re-runs when the connection state changes.
  const logsRef = useRef(logs);
  const updateRef = useRef(updateDay);
  useEffect(() => {
    logsRef.current = logs;
    updateRef.current = updateDay;
  }, [logs, updateDay]);

  const sync = useCallback(async () => {
    if (!health.connected || !healthAvailable()) return;
    const today = todayISO();
    for (const date of [addDays(today, -1), today]) {
      const steps = await stepsOn(date);
      if (steps !== null && logsRef.current[date]?.steps !== steps) updateRef.current(date, (d) => ({ ...d, steps }));
    }
  }, [health.connected]);

  useEffect(() => {
    if (!auto) return;
    sync();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && sync());
    return () => sub.remove();
  }, [sync, auto]);

  return sync;
}

/** Ask for Apple Health access and remember that the user connected. */
export function useConnectHealth() {
  const { setHealth } = useStore();
  const [busy, setBusy] = useState(false);
  const connect = useCallback(async () => {
    setBusy(true);
    try {
      const ok = await connectHealth();
      if (ok) await setHealth({ connected: true, connectedAt: new Date().toISOString() });
      return ok;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  }, [setHealth]);
  return { available: healthAvailable(), connect, busy };
}

/** Latest vitals + weight history, refreshed whenever the screen gains focus. */
export function useVitals() {
  const { health } = useStore();
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [weights, setWeights] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!health.connected || !healthAvailable()) return;
    setLoading(true);
    const [v, w] = await Promise.all([readVitals(), weightHistory()]);
    setVitals(v);
    setWeights(w);
    setLoading(false);
  }, [health.connected]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  return { vitals, weights, loading, refresh };
}
