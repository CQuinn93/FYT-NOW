import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Image, Platform, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { Text } from '@/components/Text';
import { Badge, Button, C, Card, H2, IconBadge, Label, P, Row, Segmented, type IconName } from '@/components/ui';
import { checkInForWeek, nextCheckInDate, planWeekOf, POSES, weekLabel } from '@/lib/checkins';
import { prettyDate, todayISO } from '@/lib/dates';
import { kgToLb } from '@/lib/nutrition';
import { photoUri } from '@/lib/photos';
import { useStore } from '@/lib/store';
import type { CheckIn, Pose } from '@/lib/types';
import { useConnectHealth, useVitals } from '@/lib/useHealth';

function confirm(title: string, msg: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${msg}`)) onYes();
  } else Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onYes }]);
}

export default function Progress() {
  const { profile, checkIns, deleteCheckIn, health, saveProfile } = useStore();
  const { vitals, weights } = useVitals();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pose, setPose] = useState<Pose>('front');
  if (!profile) return null;

  const imperial = profile.units === 'imperial';
  const fmtW = (kg: number) => (imperial ? `${Math.round(kgToLb(kg))} lb` : `${Math.round(kg * 10) / 10} kg`);
  const today = todayISO();
  const week = planWeekOf(profile.planStart, today);
  const thisWeek = checkInForWeek(checkIns, week);
  const baseline = checkIns[0];
  const later = checkIns.slice(1);
  const compare = later.find((c) => c.id === selectedId) ?? later[later.length - 1];
  const poses = POSES.filter((p) => baseline?.photos[p.key]);
  const activePose = poses.some((p) => p.key === pose) ? pose : 'front';

  const healthWeight = vitals?.weightKg;
  const weightDiffers = healthWeight && Math.abs(healthWeight.value - profile.weightKg) >= 0.3;

  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 16, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      {/* This week's check-in */}
      <Card style={thisWeek ? undefined : { borderColor: C.accent, backgroundColor: '#0F1A13' }}>
        <Row gap={12}>
          <IconBadge name={thisWeek ? 'checkmark-done-outline' : 'camera-outline'} />
          <View style={{ flex: 1, gap: 2 }}>
            <Label>{weekLabel(week)} check-in</Label>
            <H2>{thisWeek ? 'Done for this week' : checkIns.length ? 'Your check-in is due' : 'Take your starting photos'}</H2>
          </View>
        </Row>
        <P dim style={{ fontSize: 14, lineHeight: 20 }}>
          {thisWeek
            ? `Next check-in opens ${prettyDate(nextCheckInDate(profile.planStart, today))}.`
            : checkIns.length
              ? 'Front, side and back photos plus a weigh-in. Takes about two minutes.'
              : 'These become your baseline — every week is compared side by side with them.'}
        </P>
        <Button title={thisWeek ? 'Edit this week' : checkIns.length ? 'Start check-in' : 'Take starting photos'} variant={thisWeek ? 'secondary' : 'primary'} icon={thisWeek ? 'create-outline' : 'camera'} onPress={() => router.push('/check-in')} />
      </Card>

      {/* Side-by-side comparison */}
      {baseline && (
        <Card style={{ gap: 14 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <H2>Your progress</H2>
            {compare?.weightKg && baseline.weightKg ? <WeightDelta kg={compare.weightKg - baseline.weightKg} fmt={fmtW} /> : null}
          </Row>
          {poses.length > 1 && <Segmented value={activePose} onChange={setPose} options={poses.map((p) => ({ value: p.key, label: p.label }))} />}
          <Row gap={10} style={{ alignItems: 'flex-start' }}>
            <PhotoPanel c={baseline} pose={activePose} fmt={fmtW} tag="Start" />
            {compare ? (
              <PhotoPanel c={compare} pose={activePose} fmt={fmtW} tag={weekLabel(compare.week)} highlight />
            ) : (
              <View style={{ flex: 1, gap: 8 }}>
                <View style={{ aspectRatio: 3 / 4, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: C.border, alignItems: 'center', justifyContent: 'center', padding: 12 }}>
                  <Ionicons name="time-outline" size={22} color={C.faint} />
                  <Text style={{ color: C.faint, fontSize: 12, textAlign: 'center', marginTop: 6 }}>Next week’s photo appears here</Text>
                </View>
              </View>
            )}
          </Row>

          {later.length > 1 && (
            <View style={{ gap: 8 }}>
              <Label>Compare with</Label>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {later.map((c) => {
                  const on = c.id === compare?.id;
                  const ref = c.photos[activePose] ?? c.photos.front;
                  return (
                    <Pressable key={c.id} onPress={() => setSelectedId(c.id)} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ width: 58, gap: 4, alignItems: 'center' }}>
                      <View style={{ width: 58, height: 77, borderRadius: 10, overflow: 'hidden', borderWidth: 2, borderColor: on ? C.accent : 'transparent', backgroundColor: C.card2 }}>
                        {ref ? <Image source={{ uri: photoUri(ref) }} style={{ width: '100%', height: '100%' }} /> : null}
                      </View>
                      <Text style={{ color: on ? C.accent : C.dim, fontSize: 11, fontWeight: '600' }}>{weekLabel(c.week)}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {compare && (
            <Row>
              <Button small variant="secondary" title="Edit" icon="create-outline" onPress={() => router.push({ pathname: '/check-in', params: { id: compare.id } })} style={{ flex: 1 }} />
              <Button
                small
                variant="danger"
                title="Delete"
                icon="trash-outline"
                onPress={() => confirm(`Delete ${weekLabel(compare.week)} check-in?`, 'Its photos are removed from this device. This can’t be undone.', () => deleteCheckIn(compare.id))}
                style={{ flex: 1 }}
              />
            </Row>
          )}
        </Card>
      )}

      {/* Weight */}
      <WeightCard checkIns={checkIns} healthWeights={weights} fmt={fmtW} profileKg={profile.weightKg} />
      {weightDiffers && healthWeight && (
        <Card style={{ gap: 10 }}>
          <P style={{ fontSize: 14 }}>
            Apple Health has a newer weight ({fmtW(healthWeight.value)}, {prettyDate(healthWeight.date)}). Your calorie targets use {fmtW(profile.weightKg)}.
          </P>
          <Button small title={`Use ${fmtW(healthWeight.value)} for my targets`} onPress={() => saveProfile({ ...profile, weightKg: Math.round(healthWeight.value * 10) / 10 })} />
        </Card>
      )}

      {/* Apple Health vitals */}
      <HealthSection connected={health.connected} vitals={vitals} fmtW={fmtW} />
    </ScrollView>
  );
}

function WeightDelta({ kg, fmt }: { kg: number; fmt: (kg: number) => string }) {
  const r = Math.round(kg * 10) / 10;
  if (r === 0) return <Badge text="No change" color={C.dim} />;
  return <Badge text={`${r > 0 ? '+' : '−'}${fmt(Math.abs(r))}`} color={C.text} icon={r > 0 ? 'arrow-up' : 'arrow-down'} />;
}

function PhotoPanel({ c, pose, fmt, tag, highlight }: { c: CheckIn; pose: Pose; fmt: (kg: number) => string; tag: string; highlight?: boolean }) {
  const ref = c.photos[pose];
  return (
    <View style={{ flex: 1, gap: 8 }}>
      <View style={{ aspectRatio: 3 / 4, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card2, borderWidth: 1, borderColor: highlight ? C.accent : C.border, alignItems: 'center', justifyContent: 'center' }}>
        {ref ? <Image source={{ uri: photoUri(ref) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <Text style={{ color: C.faint, fontSize: 12 }}>No {pose} photo</Text>}
        <View style={{ position: 'absolute', left: 8, top: 8, backgroundColor: highlight ? C.accent : '#000000B3', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
          <Text style={{ color: highlight ? C.accentInk : C.text, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 }}>{tag}</Text>
        </View>
      </View>
      <View>
        <Text style={{ color: C.text, fontSize: 13, fontWeight: '600' }}>{prettyDate(c.date)}</Text>
        <Text style={{ color: C.dim, fontSize: 12 }}>{c.weightKg ? fmt(c.weightKg) : 'No weigh-in'}</Text>
      </View>
    </View>
  );
}

function WeightCard({ checkIns, healthWeights, fmt, profileKg }: { checkIns: CheckIn[]; healthWeights: { value: number; date: string }[]; fmt: (kg: number) => string; profileKg: number }) {
  // One point per day: Apple Health readings, with check-in weigh-ins filling the gaps.
  const series = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const c of checkIns) if (c.weightKg) byDay.set(c.date, c.weightKg);
    for (const w of healthWeights) byDay.set(w.date, w.value);
    return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, value]) => ({ date, value }));
  }, [checkIns, healthWeights]);

  const latest = series[series.length - 1];
  const first = series[0];
  const width = 300;
  const height = 70;
  const vals = series.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const pts = series.map((p, i) => [series.length > 1 ? (i / (series.length - 1)) * (width - 8) + 4 : width / 2, height - 6 - ((p.value - min) / span) * (height - 12)] as const);

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>Weight</Label>
        {latest && first && series.length > 1 ? <WeightDelta kg={latest.value - first.value} fmt={fmt} /> : null}
      </Row>
      <Row style={{ alignItems: 'flex-end' }} gap={8}>
        <Text style={{ color: C.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.6 }}>{fmt(latest?.value ?? profileKg)}</Text>
        <Text style={{ color: C.faint, fontSize: 13, marginBottom: 6 }}>{latest ? prettyDate(latest.date) : 'from your profile'}</Text>
      </Row>
      {series.length > 1 ? (
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
          <Polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={C.accent} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <Circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={3.5} fill={C.accent} />
        </Svg>
      ) : (
        <P dim style={{ fontSize: 13 }}>Weigh in with each check-in (or connect Apple Health) to see your trend.</P>
      )}
    </Card>
  );
}

function HealthSection({ connected, vitals, fmtW }: { connected: boolean; vitals: ReturnType<typeof useVitals>['vitals']; fmtW: (kg: number) => string }) {
  const { available, connect, busy } = useConnectHealth();

  if (!available)
    return (
      <Card>
        <Row gap={12}>
          <IconBadge name="heart-outline" active={false} />
          <View style={{ flex: 1, gap: 2 }}>
            <H2>Apple Health</H2>
            <P dim style={{ fontSize: 13, lineHeight: 19 }}>Available in the FYT iPhone app. Until then, log steps and weight manually.</P>
          </View>
        </Row>
      </Card>
    );

  if (!connected)
    return (
      <Card style={{ gap: 14 }}>
        <Row gap={12}>
          <IconBadge name="heart" />
          <View style={{ flex: 1, gap: 2 }}>
            <H2>Connect Apple Health</H2>
            <P dim style={{ fontSize: 13, lineHeight: 19 }}>Sync steps automatically and see your weight, heart rate, sleep and more. FYT only reads data — it never writes to Health.</P>
          </View>
        </Row>
        <Button title="Connect Apple Health" icon="heart" onPress={connect} loading={busy} />
      </Card>
    );

  const tiles: { icon: IconName; label: string; value: string; sub?: string }[] = [
    { icon: 'footsteps-outline', label: 'Steps today', value: vitals?.steps != null ? vitals.steps.toLocaleString() : '—' },
    { icon: 'flame-outline', label: 'Active energy', value: vitals?.activeKcal != null ? `${vitals.activeKcal} kcal` : '—' },
    { icon: 'navigate-outline', label: 'Distance', value: vitals?.distanceKm != null ? `${vitals.distanceKm.toFixed(1)} km` : '—' },
    { icon: 'moon-outline', label: 'Sleep', value: vitals?.sleepHours != null ? `${Math.floor(vitals.sleepHours)}h ${Math.round((vitals.sleepHours % 1) * 60)}m` : '—', sub: 'last night' },
    { icon: 'heart-outline', label: 'Resting HR', value: vitals?.restingHr ? `${Math.round(vitals.restingHr.value)} bpm` : '—', sub: vitals?.restingHr ? prettyDate(vitals.restingHr.date) : undefined },
    { icon: 'pulse-outline', label: 'HRV', value: vitals?.hrv ? `${Math.round(vitals.hrv.value)} ms` : '—', sub: vitals?.hrv ? prettyDate(vitals.hrv.date) : undefined },
    { icon: 'speedometer-outline', label: 'VO₂ max', value: vitals?.vo2max ? vitals.vo2max.value.toFixed(1) : '—', sub: vitals?.vo2max ? prettyDate(vitals.vo2max.date) : undefined },
    { icon: 'scale-outline', label: 'Weight', value: vitals?.weightKg ? fmtW(vitals.weightKg.value) : '—', sub: vitals?.bodyFatPct ? `${vitals.bodyFatPct.value.toFixed(1)}% body fat` : undefined },
  ];

  return (
    <View style={{ gap: 10 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>Apple Health</Label>
        <Badge text="Connected" icon="checkmark" />
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {tiles.map((t) => (
          <View key={t.label} style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, gap: 6 }}>
            <Row gap={6}>
              <Ionicons name={t.icon} size={15} color={C.accent} />
              <Text style={{ color: C.dim, fontSize: 12, fontWeight: '500' }}>{t.label}</Text>
            </Row>
            <Text style={{ color: C.text, fontSize: 20, fontWeight: '700', letterSpacing: -0.3 }}>{t.value}</Text>
            {t.sub ? <Text style={{ color: C.faint, fontSize: 11 }}>{t.sub}</Text> : null}
          </View>
        ))}
      </View>
      <P dim style={{ fontSize: 12, lineHeight: 17 }}>Missing a value? Check FYT’s access in the Health app → Profile → Apps → FYT.</P>
    </View>
  );
}
