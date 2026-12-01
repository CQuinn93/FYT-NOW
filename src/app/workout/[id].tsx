// Session detail + guided interval timer (timestamp-based so it survives backgrounding).

import { Stack, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, Vibration, View } from 'react-native';
import { RescheduleSheet } from '@/components/RescheduleSheet';
import { StrengthWorkout } from '@/components/StrengthWorkout';
import { Text } from '@/components/Text';
import { Badge, Bar, Button, C, Card, H1, Label, P, Row } from '@/components/ui';
import { fmtDuration, prettyDate } from '@/lib/dates';
import { KIND_COLOR } from '@/lib/plan';
import { useStore } from '@/lib/store';

const INTENSITY_COLOR = { walk: '#A3A3A3', easy: '#86EFAC', steady: '#22C55E', hard: '#FAFAFA', rest: '#6B6B6B' } as const;

export default function Workout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { plan, logs, updateDay } = useStore();
  const session = useMemo(() => plan.flatMap((w) => w.sessions).find((s) => s.id === id), [plan, id]);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Timer state
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0); // accumulated while paused
  const startedAt = useRef<number | null>(null);
  const [, tick] = useState(0);
  const lastSeg = useRef(-1);

  const totalSec = useMemo(() => (session?.segments ?? []).reduce((a, s) => a + s.seconds, 0), [session]);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const el = elapsedMs + (startedAt.current ? Date.now() - startedAt.current : 0);
      if (el >= totalSec * 1000) {
        // Session finished: stop the clock.
        Vibration.vibrate([0, 400, 200, 400]);
        startedAt.current = null;
        setElapsedMs(totalSec * 1000);
        setRunning(false);
      } else tick((n) => n + 1);
    }, 250);
    return () => clearInterval(t);
  }, [running, elapsedMs, totalSec]);

  if (!session) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: 20 }}>
        <P>Session not found.</P>
      </View>
    );
  }

  const done = logs[session.date]?.completed.includes(session.id) ?? false;
  const segments = session.segments ?? [];
  const elapsed = (elapsedMs + (running && startedAt.current ? Date.now() - startedAt.current : 0)) / 1000;

  let acc = 0;
  let segIdx = segments.length;
  for (let i = 0; i < segments.length; i++) {
    if (elapsed < acc + segments[i].seconds) {
      segIdx = i;
      break;
    }
    acc += segments[i].seconds;
  }
  const finished = segments.length > 0 && segIdx >= segments.length;
  const cur = segments[segIdx];
  const segLeft = cur ? acc + cur.seconds - elapsed : 0;

  // Buzz on segment change (ref mutation only — no state updates during render)
  if (running && !finished && segIdx !== lastSeg.current) {
    if (lastSeg.current !== -1) Vibration.vibrate(500);
    lastSeg.current = segIdx;
  }

  const toggle = () => {
    if (running) {
      setElapsedMs((e) => e + (Date.now() - (startedAt.current ?? Date.now())));
      startedAt.current = null;
      setRunning(false);
    } else {
      if (finished) {
        setElapsedMs(0);
        lastSeg.current = -1;
      }
      startedAt.current = Date.now();
      setRunning(true);
    }
  };
  const skip = () => {
    if (!cur) return;
    const target = (acc + cur.seconds) * 1000 + 10;
    setElapsedMs(target);
    if (running) startedAt.current = Date.now();
  };
  const resetTimer = () => {
    setRunning(false);
    setElapsedMs(0);
    startedAt.current = null;
    lastSeg.current = -1;
  };

  const markDone = () => {
    updateDay(session.date, (d) => ({
      ...d,
      completed: d.completed.includes(session.id) ? d.completed.filter((x) => x !== session.id) : [...d.completed, session.id],
    }));
    if (!done) router.back();
  };

  const color = KIND_COLOR[session.kind];
  const showTimer = segments.length > 1 || session.kind === 'runwalk';

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 50, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      <Stack.Screen options={{ title: prettyDate(session.date) }} />
      <Row gap={8}>
        <Badge text={session.kind === 'runwalk' ? 'Run / walk' : session.kind} color={color} />
        <Badge text={`Week ${session.week} · ${session.phase}`} color={C.dim} />
      </Row>
      <H1>{session.title}</H1>
      <P dim>{session.description}</P>
      {session.adjustedNote ? <Badge text="Adjusted" icon="pause-circle-outline" color={C.dim} /> : null}
      {session.adjustedNote ? <P dim style={{ fontSize: 13 }}>{session.adjustedNote}</P> : null}
      {session.status === 'moved' && session.originalDate ? <P dim style={{ fontSize: 13 }}>Moved from {prettyDate(session.originalDate)}.</P> : null}
      <Row gap={18}>
        <Stat label="Duration" value={`${session.minutes} min`} />
        {session.distanceKm ? <Stat label="Distance" value={`${session.distanceKm} km`} /> : null}
        <Stat label="Est. burn" value={`${session.estKcal} kcal`} />
      </Row>

      {showTimer && (
        <Card style={{ alignItems: 'center', gap: 14, borderColor: cur ? INTENSITY_COLOR[cur.intensity] + '88' : C.border }}>
          <Label>{finished ? 'Session complete' : running ? 'Now' : elapsed > 0 ? 'Paused' : 'Guided timer'}</Label>
          <Text style={{ color: cur ? INTENSITY_COLOR[cur.intensity] : C.accent, fontSize: 30, fontWeight: '900' }}>{finished ? 'Nailed it' : cur?.label}</Text>
          {!finished && <Text style={{ color: C.text, fontSize: 72, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{clock(segLeft)}</Text>}
          {!finished && segments[segIdx + 1] && (
            <P dim>
              Next: {segments[segIdx + 1].label} · {fmtDuration(segments[segIdx + 1].seconds)}
            </P>
          )}
          <View style={{ alignSelf: 'stretch', gap: 6 }}>
            <Bar value={elapsed} max={totalSec} color={C.accent} height={10} />
            <Row style={{ justifyContent: 'space-between' }}>
              <P dim style={{ fontSize: 12 }}>{clock(elapsed)}</P>
              <P dim style={{ fontSize: 12 }}>-{clock(Math.max(0, totalSec - elapsed))}</P>
            </Row>
          </View>
          <Row style={{ alignSelf: 'stretch' }}>
            <Button variant="secondary" title="Reset" onPress={resetTimer} small />
            <Button title={running ? 'Pause' : finished ? 'Restart' : elapsed > 0 ? 'Resume' : 'Start'} onPress={toggle} style={{ flex: 1 }} />
            <Button variant="secondary" title="Skip ›" onPress={skip} small disabled={finished} />
          </Row>
          <P dim style={{ fontSize: 12, textAlign: 'center' }}>Phone buzzes at every change. Keep the screen on for the best experience.</P>
        </Card>
      )}

      {segments.length > 0 && (
        <Card style={{ gap: 6 }}>
          <Label>Structure</Label>
          <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', gap: 1 }}>
            {segments.map((s, i) => (
              <View key={i} style={{ flex: s.seconds, backgroundColor: INTENSITY_COLOR[s.intensity], opacity: i === segIdx && running ? 1 : 0.75 }} />
            ))}
          </View>
          {compress(segments).map((g, i) => (
            <Row key={i} style={{ justifyContent: 'space-between', paddingVertical: 3 }}>
              <Row gap={8}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: INTENSITY_COLOR[g.intensity] }} />
                <Text style={{ color: C.text }}>{g.label}</Text>
              </Row>
              <Text style={{ color: C.dim }}>{g.text}</Text>
            </Row>
          ))}
        </Card>
      )}

      {session.kind === 'gym' && <StrengthWorkout session={session} />}

      {session.status === 'skipped' ? (
        <Button variant="secondary" title="Cancelled — restore or move" icon="arrow-undo-outline" onPress={() => setSheetOpen(true)} />
      ) : (
        <>
          <Button title={done ? 'Completed — tap to undo' : 'Mark session complete'} icon={done ? 'checkmark-circle' : 'checkmark'} variant={done ? 'secondary' : 'primary'} onPress={markDone} />
          {!done && <Button variant="ghost" title="Rearrange or cancel" icon="calendar-outline" onPress={() => setSheetOpen(true)} />}
        </>
      )}
      <RescheduleSheet session={sheetOpen ? session : null} onClose={() => setSheetOpen(false)} />
    </ScrollView>
  );
}

function clock(sec: number) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Collapse repeated run/walk pairs into "8 × 1:00 run / 1:30 walk" style rows. */
function compress(segs: { label: string; seconds: number; intensity: keyof typeof INTENSITY_COLOR }[]) {
  const out: { label: string; text: string; intensity: keyof typeof INTENSITY_COLOR }[] = [];
  const reps = segs.filter((s) => /^(Run|Fast)/.test(s.label));
  const recov = segs.filter((s) => /^(Walk|Jog recovery)$/.test(s.label));
  const first = segs[0];
  const last = segs[segs.length - 1];
  if (reps.length > 1 && segs.length > 3) {
    out.push({ label: first.label, text: fmtDuration(first.seconds), intensity: first.intensity });
    out.push({ label: `${reps.length} × ${reps[0].label.replace(/\s*\d+\/\d+/, '')}`, text: fmtDuration(reps[0].seconds), intensity: reps[0].intensity });
    if (recov[0]) out.push({ label: `${recov.length} × ${recov[0].label}`, text: fmtDuration(recov[0].seconds), intensity: recov[0].intensity });
    out.push({ label: last.label, text: fmtDuration(last.seconds), intensity: last.intensity });
    return out;
  }
  return segs.map((s) => ({ label: s.label, text: fmtDuration(s.seconds), intensity: s.intensity }));
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={{ color: C.faint, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: C.text, fontSize: 18, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}
