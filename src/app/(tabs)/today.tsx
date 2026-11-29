import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Badge, Button, C, Card, H1, H2, Label, MacroRow, P, Ring, Row } from '@/components/ui';
import { daysBetween, prettyDate, todayISO } from '@/lib/dates';
import { SLOT_LABEL, SLOTS } from '@/lib/mealPlanner';
import { KIND_COLOR, raceDate, weekFor } from '@/lib/plan';
import { useDay, useStore } from '@/lib/store';
import type { Session } from '@/lib/types';

export default function Today() {
  const { profile, plan, updateDay } = useStore();
  const date = todayISO();
  const day = useDay(date);
  const [stepsText, setStepsText] = useState('');
  if (!profile || !day) return null;

  const { targets, consumed, sessions, log, slots } = day;
  const week = weekFor(plan, date);
  const race = raceDate(plan);
  const daysToRace = race ? daysBetween(date, race) : null;
  const upcoming = plan.flatMap((w) => w.sessions).find((s) => s.date > date && s.kind !== 'gym');
  const remaining = targets.kcal - consumed.kcal;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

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
          {week ? <Badge text={`Week ${week.week} of ${plan.length} · ${week.phase}`} /> : <Badge text="Plan starts Monday" color={C.carbs} />}
          {daysToRace !== null && daysToRace >= 0 && <Badge text={`${daysToRace} days to marathon`} color={C.carbs} />}
          {week?.cutback && <Badge text="Cut-back week" color={C.good} />}
        </Row>
      </View>

      {/* Training */}
      <Label>Today’s training</Label>
      {sessions.length ? (
        sessions.map((s) => <SessionCard key={s.id} s={s} done={log.completed.includes(s.id)} />)
      ) : (
        <Card>
          <H2>Rest day 🌿</H2>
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
          {log.steps !== null && log.steps >= profile.dailyStepGoal && <Badge text="Goal hit ✓" color={C.good} />}
        </Row>
        <P dim style={{ fontSize: 13 }}>
          Your minimum {profile.dailyStepGoal.toLocaleString()} steps are already in your calories. Log your total from the Health app at the end of the day — extra steps add extra fuel.
        </P>
        <Row>
          <TextInput
            value={stepsText}
            onChangeText={setStepsText}
            placeholder="Total steps today"
            placeholderTextColor={C.faint}
            keyboardType="number-pad"
            onSubmitEditing={saveSteps}
            style={{ flex: 1, backgroundColor: C.card2, color: C.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 }}
          />
          <Button small title="Log" onPress={saveSteps} disabled={!stepsText} />
        </Row>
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
                {e.eaten && <Text style={{ color: C.accentInk, fontWeight: '900', fontSize: 13 }}>✓</Text>}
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
    </ScrollView>
  );
}

function SessionCard({ s, done }: { s: Session; done: boolean }) {
  const color = KIND_COLOR[s.kind];
  return (
    <Card onPress={() => router.push(`/workout/${s.id}`)} style={{ borderLeftWidth: 4, borderLeftColor: color }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Badge text={s.kind === 'runwalk' ? 'Run / walk' : s.kind} color={color} />
        {done && <Badge text="Done ✓" color={C.good} />}
      </Row>
      <H2>{s.title}</H2>
      <P dim numberOfLines={2}>{s.description}</P>
      <Row gap={16}>
        <Stat label="Time" value={`${s.minutes} min`} />
        {s.distanceKm ? <Stat label="Distance" value={`${s.distanceKm} km`} /> : null}
        <Stat label="Burn" value={`~${s.estKcal} kcal`} />
      </Row>
      <Button title={done ? 'View session' : s.segments ? 'Start session' : 'Open workout'} variant={done ? 'secondary' : 'primary'} onPress={() => router.push(`/workout/${s.id}`)} />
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
