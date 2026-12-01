import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Text } from '@/components/Text';
import { Badge, C, Card, H2, Label, P, Row } from '@/components/ui';
import { DAY_SHORT, prettyDate, todayISO, weekday } from '@/lib/dates';
import { KIND_COLOR, PHASES, weekFor } from '@/lib/plan';
import { useStore } from '@/lib/store';

export default function Train() {
  const { plan, logs } = useStore();
  const today = todayISO();
  const current = weekFor(plan, today);
  const [phaseFilter, setPhaseFilter] = useState<string | null>(null);

  const completed = useMemo(() => new Set(Object.values(logs).flatMap((l) => l.completed)), [logs]);
  const allSessions = plan.flatMap((w) => w.sessions).filter((s) => s.status !== 'skipped');
  const pastSessions = allSessions.filter((s) => s.date <= today);
  const doneCount = pastSessions.filter((s) => completed.has(s.id)).length;
  const totalKmDone = allSessions.filter((s) => completed.has(s.id)).reduce((a, s) => a + (s.distanceKm ?? 0), 0);

  const [showPast, setShowPast] = useState(false);
  const firstWeek = current?.week ?? 1;
  const data = phaseFilter ? plan.filter((w) => w.phase === phaseFilter) : showPast ? plan : plan.filter((w) => w.week >= firstWeek);
  const phases = PHASES.filter((p) => plan.some((w) => w.phase === p.name));
  const maxKm = Math.max(...plan.map((w) => w.totalKm), 1);

  return (
    <FlatList
      data={data}
      keyExtractor={(w) => String(w.week)}
      contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <Row gap={10}>
            <Card style={{ flex: 1, padding: 14 }}>
              <Label>Sessions done</Label>
              <H2>
                {doneCount}
                <Text style={{ color: C.dim, fontSize: 14 }}>/{pastSessions.length} due</Text>
              </H2>
            </Card>
            <Card style={{ flex: 1, padding: 14 }}>
              <Label>Km logged</Label>
              <H2>{Math.round(totalKmDone)}</H2>
            </Card>
          </Row>
          {/* Volume chart: weekly km across the whole journey */}
          <Card style={{ padding: 14 }}>
            <Label>The journey · weekly km</Label>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 70, gap: 2 }}>
              {plan.map((w) => (
                <View
                  key={w.week}
                  style={{
                    flex: 1,
                    height: Math.max(3, (w.totalKm / maxKm) * 70),
                    borderRadius: 2,
                    backgroundColor: w.week === current?.week ? C.accent : w.phase === 'Foundation' ? '#22C55E55' : w.cutback ? '#FAFAFA22' : '#FAFAFA66',
                  }}
                />
              ))}
            </View>
            <Row style={{ justifyContent: 'space-between' }}>
              <P dim style={{ fontSize: 12 }}>Week 1</P>
              <P dim style={{ fontSize: 12 }}>Race · week {plan.length}</P>
            </Row>
          </Card>
          <Card onPress={() => router.push('/my-workouts')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}>
            <Ionicons name="barbell-outline" size={20} color={C.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>My workouts</Text>
              <Text style={{ color: C.faint, fontSize: 12 }}>Create your own strength sessions</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.faint} />
          </Card>
          <Row style={{ flexWrap: 'wrap' }} gap={8}>
            <PhaseChip label="All" active={!phaseFilter} onPress={() => setPhaseFilter(null)} />
            {phases.map((p) => (
              <PhaseChip key={p.key} label={p.name} active={phaseFilter === p.name} onPress={() => setPhaseFilter(p.name)} />
            ))}
          </Row>
          {!phaseFilter && firstWeek > 1 && (
            <Pressable onPress={() => setShowPast((v) => !v)}>
              <Text style={{ color: C.accent, fontWeight: '700' }}>{showPast ? 'Hide past weeks' : `Show ${firstWeek - 1} past week${firstWeek > 2 ? 's' : ''}`}</Text>
            </Pressable>
          )}
        </View>
      }
      renderItem={({ item: w }) => {
        const isCurrent = w.week === current?.week;
        return (
          <Card style={isCurrent && { borderColor: C.accent }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View>
                <Label style={isCurrent && { color: C.accent }}>
                  Week {w.week} · {w.phase}
                  {isCurrent ? ' · NOW' : ''}
                </Label>
                <H2 style={{ marginTop: 2 }}>{w.focus}</H2>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {w.totalKm > 0 && <Text style={{ color: C.text, fontWeight: '800' }}>{w.totalKm} km</Text>}
                <P dim style={{ fontSize: 12 }}>{prettyDate(w.startDate)}</P>
              </View>
            </Row>
            {w.cutback && <Badge text="Cut-back week — absorb the training" color={C.good} />}
            <View style={{ gap: 2 }}>
              {w.sessions.map((s) => {
                const done = completed.has(s.id);
                const skipped = s.status === 'skipped';
                const missed = !done && !skipped && s.date < today;
                return (
                  <Pressable key={s.id} onPress={() => router.push(`/workout/${s.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                    <Text style={{ color: s.date === today ? C.accent : C.dim, width: 34, fontWeight: '700', fontSize: 13 }}>{DAY_SHORT[weekday(s.date)]}</Text>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: KIND_COLOR[s.kind] }} />
                    <Text style={{ color: missed || skipped ? C.faint : C.text, flex: 1, fontSize: 15, textDecorationLine: done || skipped ? 'line-through' : 'none' }} numberOfLines={1}>
                      {s.title}
                    </Text>
                    {s.status === 'moved' && <Ionicons name="swap-horizontal" size={14} color={C.dim} accessibilityLabel="Moved" />}
                    {s.adjustedNote && <Ionicons name="pause-circle-outline" size={14} color={C.dim} accessibilityLabel="Held" />}
                    {done ? (
                      <Ionicons name="checkmark-circle" size={16} color={C.good} />
                    ) : skipped ? (
                      <Text style={{ color: C.faint, fontSize: 12 }}>Cancelled</Text>
                    ) : missed ? (
                      <Text style={{ color: C.warn, fontSize: 12, fontWeight: '600' }}>Missed</Text>
                    ) : (
                      <Text style={{ color: C.faint, fontSize: 13 }}>{`${s.minutes}′`}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Card>
        );
      }}
    />
  );
}

function PhaseChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, backgroundColor: active ? C.accent : C.card, borderWidth: 1, borderColor: active ? C.accent : C.border }}>
      <Text style={{ color: active ? C.accentInk : C.text, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}
