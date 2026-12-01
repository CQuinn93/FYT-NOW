import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/Text';
import { ItemList, notify } from '@/components/meal';
import { Badge, Button, C, Card, H2, Label, MacroPills, MacroRow, P, Row } from '@/components/ui';
import { AIError, generateDayPlan } from '@/lib/ai';
import { addDays, DAY_SHORT, fromISO, todayISO, weekday } from '@/lib/dates';
import { SLOT_LABEL, SLOTS } from '@/lib/mealPlanner';
import { useDay, useStore } from '@/lib/store';
import type { Meal, MealSlot } from '@/lib/types';

export default function Fuel() {
  const { profile, apiKey, updateDay } = useStore();
  const [date, setDate] = useState(todayISO());
  const day = useDay(date);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<MealSlot | null>(null);
  if (!profile || !day) return null;
  const { targets, slots, consumed, plannedTotals, log, sessions } = day;

  const strip = Array.from({ length: 7 }, (_, i) => addDays(todayISO(), i - 1));

  const shuffle = () =>
    updateDay(date, (d) => {
      // keep eaten / replaced meals, re-roll the rest
      const kept = Object.fromEntries(Object.entries(d.slots).filter(([, e]) => e && (e.eaten || e.replaced)));
      return { ...d, slots: kept, planSeed: (d.planSeed * 1103515245 + 12345) >>> 0 };
    });

  const aiPlan = async () => {
    if (!apiKey) return notify('Add an AI key first', 'Go to You → AI assistant to add your Anthropic API key.');
    setBusy(true);
    try {
      const ctx = sessions.length ? sessions.map((s) => `${s.title} (${s.minutes} min, ~${s.estKcal} kcal)`).join('; ') : 'Rest day';
      const meals = await generateDayPlan(apiKey, profile, targets, ctx);
      updateDay(date, (d) => {
        const next = { ...d.slots };
        for (const s of SLOTS) if (!d.slots[s]?.eaten) next[s] = { meal: meals[s], eaten: false, replaced: false };
        return { ...d, slots: next };
      });
    } catch (e) {
      notify('AI meal plan failed', e instanceof AIError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const setSlot = (slot: MealSlot, patch: Partial<{ eaten: boolean }>) =>
    updateDay(date, (d) => ({ ...d, slots: { ...d.slots, [slot]: { ...slots[slot], ...patch } } }));

  const resetSlot = (slot: MealSlot) =>
    updateDay(date, (d) => {
      const next = { ...d.slots };
      delete next[slot];
      return { ...d, slots: next };
    });

  const removeExtra = (id: string) => updateDay(date, (d) => ({ ...d, extras: d.extras.filter((m) => m.id !== id) }));

  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 40, maxWidth: 720, width: '100%', alignSelf: 'center' }}>
      {/* Day strip */}
      <Row gap={6}>
        {strip.map((d) => {
          const active = d === date;
          return (
            <Pressable key={d} onPress={() => setDate(d)} style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 14, backgroundColor: active ? C.accent : C.card, borderWidth: 1, borderColor: active ? C.accent : C.border }}>
              <Text style={{ color: active ? C.accentInk : C.dim, fontSize: 11, fontWeight: '700' }}>{d === todayISO() ? 'TODAY' : DAY_SHORT[weekday(d)].toUpperCase()}</Text>
              <Text style={{ color: active ? C.accentInk : C.text, fontSize: 17, fontWeight: '800' }}>{fromISO(d).getDate()}</Text>
            </Pressable>
          );
        })}
      </Row>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <Label>Target</Label>
            <H2>{targets.kcal} kcal</H2>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Label>Eaten</Label>
            <H2 style={{ color: C.accent }}>{consumed.kcal}</H2>
          </View>
        </Row>
        <Row gap={12}>
          <MacroRow label="Protein" value={consumed.protein} target={targets.protein} color={C.protein} />
          <MacroRow label="Carbs" value={consumed.carbs} target={targets.carbs} color={C.carbs} />
          <MacroRow label="Fat" value={consumed.fat} target={targets.fat} color={C.fat} />
        </Row>
        <P dim style={{ fontSize: 13 }}>
          {sessions.length ? `Training: ${sessions.map((s) => s.title).join(' + ')} (+${targets.workoutKcal} kcal). ` : 'Rest day. '}
          Planned meals total {plannedTotals.kcal} kcal.
        </P>
        <Row>
          <Button small variant="secondary" title="↻ Shuffle" onPress={shuffle} style={{ flex: 1 }} />
          <Button small title="AI plan my day" icon="sparkles" onPress={aiPlan} loading={busy} style={{ flex: 1.4 }} />
        </Row>
      </Card>

      {SLOTS.map((slot) => {
        const e = slots[slot];
        const expanded = open === slot;
        return (
          <Card key={slot} style={e.eaten && { borderColor: C.accent + '66' }}>
            <Pressable onPress={() => setOpen(expanded ? null : slot)} style={{ gap: 8 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Label>{SLOT_LABEL[slot]}</Label>
                <Row gap={6}>
                  {e.replaced && <Badge text={e.meal.source === 'custom' ? 'Custom' : 'Your meal'} color={C.carbs} />}
                  {!e.replaced && e.meal.source === 'ai' && <Badge text="AI" color={C.text} icon="sparkles" />}
                  {!e.replaced && e.meal.source === 'planner' && <Badge text="Suggested" color={C.dim} />}
                </Row>
              </Row>
              <H2>{e.meal.name}</H2>
              <MacroPills m={e.meal.totals} />
            </Pressable>
            {expanded && <ItemList meal={e.meal} />}
            <Row>
              <Button small title={e.eaten ? 'Eaten' : 'Mark eaten'} icon={e.eaten ? 'checkmark' : undefined} variant={e.eaten ? 'primary' : 'secondary'} onPress={() => setSlot(slot, { eaten: !e.eaten })} style={{ flex: 1 }} />
              <Button small variant="secondary" title="Replace" onPress={() => router.push({ pathname: '/meal-builder', params: { date, slot, mode: 'replace' } })} style={{ flex: 1 }} />
              {(e.replaced || e.meal.source === 'ai') && <Button small variant="ghost" title="Reset" onPress={() => resetSlot(slot)} />}
            </Row>
          </Card>
        );
      })}

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Extras & snacks eaten</Label>
          <Button small variant="ghost" title="+ Add" onPress={() => router.push({ pathname: '/meal-builder', params: { date, mode: 'extra' } })} />
        </Row>
        {log.extras.length === 0 && <P dim style={{ fontSize: 14 }}>Had something off-plan? Describe it — e.g. “flat white and a blueberry muffin”.</P>}
        {log.extras.map((m: Meal) => (
          <Row key={m.id} style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <P style={{ fontWeight: '600' }}>{m.name}</P>
              <MacroPills m={m.totals} />
            </View>
            <Pressable onPress={() => removeExtra(m.id)} hitSlop={10}>
              <Ionicons name="close" size={20} color={C.faint} />
            </Pressable>
          </Row>
        ))}
      </Card>

      <Button variant="secondary" title="My custom meals" onPress={() => router.push({ pathname: '/meal-builder', params: { date, mode: 'library' } })} />
    </ScrollView>
  );
}
