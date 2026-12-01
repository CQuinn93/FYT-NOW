import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { Badge, Button, C, Card, H1, H2, IconBadge, Label, MacroRow, P, Ring, Row } from '@/components/ui';
import { checkInForWeek, planWeekOf } from '@/lib/checkins';
import { daysBetween, prettyDate, todayISO } from '@/lib/dates';
import { SLOT_LABEL, SLOTS } from '@/lib/mealPlanner';
import { RescheduleSheet } from '@/components/RescheduleSheet';
import { allSessions, KIND_COLOR, missedSessions, raceDate, weekFor } from '@/lib/plan';
import { useDay, useStore } from '@/lib/store';
import { useConnectHealth, useHealthSync } from '@/lib/useHealth';
import type { Session } from '@/lib/types';

export default function Today() {
  const { profile, plan, logs, updateDay, health, checkIns } = useStore();
  const date = todayISO();
  const day = useDay(date);
  const [stepsText, setStepsText] = useState('');
  const { available: healthAvailable, connect, busy } = useConnectHealth();
  const sync = useHealthSync({ auto: false });
  const [syncing, setSyncing] = useState(false);
  const [sheet, setSheet] = useState<Session | null>(null);
  const completed = useMemo(() => new Set(Object.values(logs).flatMap((l) => l.completed)), [logs]);
  const missed = useMemo(() => missedSessions(plan, completed, date), [plan, completed, date]);
  if (!profile || !day) return null;

  const { targets, consumed, sessions, log, slots } = day;
  const week = weekFor(plan, date);
  const race = raceDate(plan);
  const daysToRace = race ? daysBetween(date, race) : null;
  const upcoming = allSessions(plan).find((s) => s.date > date && s.kind !== 'gym' && s.status !== 'skipped');
  const remaining = targets.kcal - consumed.kcal;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const synced = health.connected && healthAvailable;
  const checkInDue = !checkInForWeek(checkIns, planWeekOf(profile.planStart, date));
  const refreshSteps = async () => {
    setSyncing(true);
    await sync();
    setSyncing(false);
  };

  const saveSteps = () => {
    const n = parseInt(stepsText.replace(/\D/g, ''), 10);
    if (!isNaN(n)) updateDay(date, (d) => ({ ...d, steps: n }));
    setStepsText('');
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      <View>
        <P dim>{prettyDate(date)}</P>
        <H1>
          {greet}, {profile.name}
        </H1>
        <Row style={{ marginTop: 8, flexWrap: 'wrap' }} gap={8}>
          {week ? <Badge text={`Week ${week.week} of ${plan.length} · ${week.phase}`} /> : <Badge text={`Plan starts ${prettyDate(profile.planStart)}`} color={C.carbs} />}
          {daysToRace !== null && daysToRace >= 0 && <Badge text={`${daysToRace} days to marathon`} color={C.carbs} />}
          {week?.cutback && <Badge text="Cut-back week" color={C.good} />}
        </Row>
      </View>

      {checkInDue && (
        <Card onPress={() => router.push('/check-in')} style={{ borderColor: C.accent, backgroundColor: '#0F1A13', flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBadge name="camera-outline" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{checkIns.length ? 'Weekly check-in due' : 'Take your starting photos'}</Text>
            <Text style={{ color: C.dim, fontSize: 13 }}>{checkIns.length ? 'Photos + weigh-in, compared with week 1.' : 'Your baseline for every weekly comparison.'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={C.dim} />
        </Card>
      )}

      {missed.length > 0 && (
        <Card style={{ borderColor: C.warn + '55', gap: 4 }}>
          <Row gap={12} style={{ marginBottom: 6 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.warn + '1F', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="calendar-clear-outline" size={20} color={C.warn} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>
                {missed.length === 1 ? '1 session missed' : `${missed.length} sessions missed`}
              </Text>
              <Text style={{ color: C.dim, fontSize: 13 }}>Life happens. Rearrange or cancel — the plan adjusts.</Text>
            </View>
          </Row>
          {missed.map((s) => (
            <Row key={s.id} gap={10} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: KIND_COLOR[s.kind] }} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.text, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
                  {s.title}
                </Text>
                <Text style={{ color: C.faint, fontSize: 12 }}>{prettyDate(s.date)}</Text>
              </View>
              <Pressable onPress={() => updateDay(s.date, (d) => ({ ...d, completed: [...d.completed, s.id] }))} accessibilityRole="button" accessibilityLabel={`Mark ${s.title} as done`} hitSlop={6} style={{ padding: 6 }}>
                <Ionicons name="checkmark-circle-outline" size={22} color={C.dim} />
              </Pressable>
              <Button small variant="secondary" title="Sort it" onPress={() => setSheet(s)} />
            </Row>
          ))}
        </Card>
      )}

      {/* Training */}
      <Label>Today’s training</Label>
      {sessions.length ? (
        sessions.map((s) => <SessionCard key={s.id} s={s} done={log.completed.includes(s.id)} onReschedule={() => setSheet(s)} />)
      ) : (
        <Card>
          <H2>Rest day</H2>
          <P dim>Recovery is when adaptation happens. Hit your {profile.dailyStepGoal.toLocaleString()} steps, stretch, sleep well.</P>
          {upcoming && (
            <P dim style={{ fontSize: 13 }}>
              Next: {upcoming.title} · {prettyDate(upcoming.date)}
            </P>
          )}
        </Card>
      )}

      {/* Fuel */}
      <Label style={{ marginTop: 6 }}>Today’s fuel</Label>
      <Card>
        <Row gap={18}>
          <Ring progress={consumed.kcal / targets.kcal} size={136}>
            <Text style={{ color: C.text, fontSize: 26, fontWeight: '900' }}>{Math.abs(remaining)}</Text>
            <Text style={{ color: C.dim, fontSize: 12 }}>{remaining >= 0 ? 'kcal left' : 'kcal over'}</Text>
          </Ring>
          <View style={{ flex: 1, gap: 12 }}>
            <MacroRow label="Protein" value={consumed.protein} target={targets.protein} color={C.protein} />
            <MacroRow label="Carbs" value={consumed.carbs} target={targets.carbs} color={C.carbs} />
            <MacroRow label="Fat" value={consumed.fat} target={targets.fat} color={C.fat} />
          </View>
        </Row>
        <View style={{ backgroundColor: C.card2, borderRadius: 14, padding: 12, gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <P dim style={{ fontSize: 13 }}>Body (BMR + living)</P>
            <P style={{ fontSize: 13 }}>{targets.baseline}</P>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <P dim style={{ fontSize: 13 }}>{targets.steps.toLocaleString()} steps{log.steps === null ? ' (minimum)' : ''}</P>
            <P style={{ fontSize: 13 }}>+{targets.stepsKcal}</P>
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <P dim style={{ fontSize: 13 }}>Training</P>
            <P style={{ fontSize: 13 }}>+{targets.workoutKcal}</P>
          </Row>
          {targets.goalAdjust !== 0 && (
            <Row style={{ justifyContent: 'space-between' }}>
              <P dim style={{ fontSize: 13 }}>Goal ({profile.goal === 'lose' ? 'deficit' : 'surplus'})</P>
              <P style={{ fontSize: 13 }}>{targets.goalAdjust > 0 ? '+' : ''}{targets.goalAdjust}</P>
            </Row>
          )}
          <View style={{ height: 1, backgroundColor: C.border }} />
          <Row style={{ justifyContent: 'space-between' }}>
            <P style={{ fontSize: 13, fontWeight: '800' }}>Target</P>
            <P style={{ fontSize: 13, fontWeight: '800', color: C.accent }}>{targets.kcal} kcal</P>
          </Row>
        </View>
      </Card>

      {/* Steps */}
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Label>Steps</Label>
            <H2>
              {(log.steps ?? 0).toLocaleString()} <Text style={{ color: C.dim, fontSize: 14 }}>/ {profile.dailyStepGoal.toLocaleString()}</Text>
            </H2>
          </View>
          {log.steps !== null && log.steps >= profile.dailyStepGoal ? <Badge text="Goal hit" icon="checkmark" color={C.good} /> : synced ? <Badge text="Apple Health" icon="heart" color={C.dim} /> : null}
        </Row>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: C.card2, overflow: 'hidden' }}>
          <View style={{ width: `${Math.min(1, (log.steps ?? 0) / profile.dailyStepGoal) * 100}%`, height: 6, borderRadius: 3, backgroundColor: C.accent }} />
        </View>
        {synced ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <P dim style={{ fontSize: 13, flex: 1 }}>Synced automatically from Apple Health. Extra steps add extra fuel.</P>
            <Button small variant="secondary" title="Refresh" icon="refresh" onPress={refreshSteps} loading={syncing} />
          </Row>
        ) : (
          <>
            <P dim style={{ fontSize: 13 }}>
              Your minimum {profile.dailyStepGoal.toLocaleString()} steps are already in your calories. Extra steps add extra fuel.
            </P>
            {healthAvailable ? (
              <Button title="Connect Apple Health" icon="heart" onPress={connect} loading={busy} />
            ) : (
              <Row>
                <TextInput
                  value={stepsText}
                  onChangeText={setStepsText}
                  placeholder="Total steps today"
                  placeholderTextColor={C.faint}
                  keyboardType="number-pad"
                  onSubmitEditing={saveSteps}
                  style={{ flex: 1, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, color: C.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 }}
                />
                <Button small title="Log" onPress={saveSteps} disabled={!stepsText} />
              </Row>
            )}
          </>
        )}
      </Card>

      {/* Meals quick view */}
      <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
        <Label>Meals</Label>
        <Pressable onPress={() => router.push('/fuel')}>
          <Text style={{ color: C.accent, fontWeight: '700' }}>Open Fuel →</Text>
        </Pressable>
      </Row>
      <Card style={{ gap: 4, paddingVertical: 8 }}>
        {SLOTS.map((s, i) => {
          const e = slots[s];
          return (
            <Pressable
              key={s}
              onPress={() => updateDay(date, (d) => ({ ...d, slots: { ...d.slots, [s]: { ...e, eaten: !e.eaten } } }))}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}
            >
              <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: e.eaten ? C.accent : C.faint, backgroundColor: e.eaten ? C.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {e.eaten && <Ionicons name="checkmark" size={14} color={C.accentInk} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: C.dim, fontSize: 12, fontWeight: '700' }}>{SLOT_LABEL[s]}</Text>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
                  {e.meal.name}
                </Text>
              </View>
              <Text style={{ color: C.dim, fontWeight: '700' }}>{e.meal.totals.kcal}</Text>
            </Pressable>
          );
        })}
        {log.extras.length > 0 && (
          <P dim style={{ fontSize: 13, paddingVertical: 8 }}>
            + {log.extras.length} extra item{log.extras.length > 1 ? 's' : ''} ({log.extras.reduce((a, m) => a + m.totals.kcal, 0)} kcal)
          </P>
        )}
      </Card>
      <RescheduleSheet session={sheet} onClose={() => setSheet(null)} />
    </ScrollView>
  );
}

function SessionCard({ s, done, onReschedule }: { s: Session; done: boolean; onReschedule: () => void }) {
  const color = KIND_COLOR[s.kind];
  return (
    <Card onPress={() => router.push(`/workout/${s.id}`)} style={{ borderLeftWidth: 4, borderLeftColor: color }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge text={s.kind === 'runwalk' ? 'Run / walk' : s.kind} color={color} />
        {done && <Badge text="Done" icon="checkmark" color={C.good} />}
      </Row>
      <H2>{s.title}</H2>
      {s.status === 'moved' && s.originalDate ? <Badge text={`Moved from ${prettyDate(s.originalDate)}`} color={C.dim} icon="swap-horizontal" /> : null}
      <P dim numberOfLines={2}>{s.adjustedNote ?? s.description}</P>
      <Row gap={16}>
        <Stat label="Time" value={`${s.minutes} min`} />
        {s.distanceKm ? <Stat label="Distance" value={`${s.distanceKm} km`} /> : null}
        <Stat label="Burn" value={`~${s.estKcal} kcal`} />
      </Row>
      <Button title={done ? 'View session' : s.segments ? 'Start session' : 'Open workout'} variant={done ? 'secondary' : 'primary'} onPress={() => router.push(`/workout/${s.id}`)} />
      {!done && (
        <Pressable onPress={onReschedule} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 }}>
          <Ionicons name="calendar-outline" size={14} color={C.dim} />
          <Text style={{ color: C.dim, fontSize: 13, fontWeight: '500' }}>Can’t make it today? Rearrange or cancel</Text>
        </Pressable>
      )}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={{ color: C.faint, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: C.text, fontSize: 16, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}
