// Describe-a-meal screen. Plain English → AI (or offline parser) → itemised macros.
// Modes: replace (swap a planned slot) · extra (log something eaten) · library (manage custom meals)

import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { Badge, Button, C, Card, H2, Label, MacroPills, P, Row } from '@/components/ui';
import { AIError, parseMeal } from '@/lib/ai';
import { todayISO } from '@/lib/dates';
import { parseMealLocally, SLOT_LABEL } from '@/lib/mealPlanner';
import { useStore } from '@/lib/store';
import type { Meal, MealSlot } from '@/lib/types';
import { ItemList, notify } from '@/components/meal';

const EXAMPLES = [
  'Two scrambled eggs on sourdough with half an avocado',
  'Chicken burrito bowl: rice, black beans, salsa, cheese, sour cream',
  'Large flat white and a banana',
  'Nando’s quarter chicken with spicy rice and coleslaw',
  'Overnight oats with whey, chia, berries and a spoon of peanut butter',
];

export default function MealBuilder() {
  const params = useLocalSearchParams<{ date?: string; slot?: MealSlot; mode?: 'replace' | 'extra' | 'library' }>();
  const date = params.date ?? todayISO();
  const mode = params.mode ?? 'extra';
  const slot = params.slot;
  const { apiKey, updateDay, customMeals, addCustomMeal, deleteCustomMeal } = useStore();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Meal | null>(null);
  const [name, setName] = useState('');
  const [tab, setTab] = useState<'describe' | 'saved'>(mode === 'library' ? 'saved' : 'describe');

  const analyse = async () => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      let meal: Meal | null;
      if (apiKey) meal = await parseMeal(apiKey, text, mode === 'library');
      else {
        meal = parseMealLocally(text);
        if (!meal) throw new AIError('Offline mode could not recognise those foods. Add an AI key in You → AI assistant to describe anything.');
      }
      setResult(meal);
      setName(meal.name);
    } catch (e) {
      notify('Could not analyse meal', e instanceof AIError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const finalMeal = (m: Meal): Meal => ({ ...m, name: name.trim() || m.name });

  const use = (m: Meal) => {
    if (mode === 'replace' && slot) {
      updateDay(date, (d) => ({ ...d, slots: { ...d.slots, [slot]: { meal: { ...m, slot }, eaten: d.slots[slot]?.eaten ?? false, replaced: true } } }));
    } else {
      updateDay(date, (d) => ({ ...d, extras: [...d.extras, { ...m, id: m.id + '-' + d.extras.length }] }));
    }
    router.back();
  };

  const save = (m: Meal) => {
    addCustomMeal(finalMeal(m));
    notify('Saved', `“${finalMeal(m).name}” is in your custom meals.`);
  };

  const actionLabel = mode === 'replace' && slot ? `Use for ${SLOT_LABEL[slot].toLowerCase()}` : 'Add to today';

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 60, maxWidth: 720, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {mode === 'replace' && slot && <Badge text={`Replacing ${SLOT_LABEL[slot]}`} color={C.carbs} />}
        <Row gap={8}>
          {(['describe', 'saved'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={{ flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center', backgroundColor: tab === t ? C.card2 : 'transparent', borderWidth: 1, borderColor: tab === t ? C.border : 'transparent' }}>
              <Text style={{ color: tab === t ? C.text : C.dim, fontWeight: '700' }}>{t === 'describe' ? 'Describe' : `Saved meals (${customMeals.length})`}</Text>
            </Pressable>
          ))}
        </Row>

        {tab === 'describe' ? (
          <>
            <P dim>
              Tell us what you’re eating in plain English. {apiKey ? 'The AI itemises it and works out calories, protein, carbs and fat.' : 'Offline mode: matches foods from the built-in library. Add an AI key for anything else.'}
            </P>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="e.g. Bowl of spaghetti bolognese with parmesan and a side salad"
              placeholderTextColor={C.faint}
              multiline
              autoFocus
              style={{ backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.border, color: C.text, padding: 16, minHeight: 110, fontSize: 17, textAlignVertical: 'top' }}
            />
            {!result && (
              <Row style={{ flexWrap: 'wrap' }} gap={8}>
                {EXAMPLES.map((e) => (
                  <Pressable key={e} onPress={() => setText(e)} style={{ paddingVertical: 7, paddingHorizontal: 11, borderRadius: 999, backgroundColor: C.card }}>
                    <Text style={{ color: C.dim, fontSize: 13 }}>{e}</Text>
                  </Pressable>
                ))}
              </Row>
            )}
            <Button title={apiKey ? 'Analyse with AI' : 'Analyse (offline)'} onPress={analyse} loading={busy} disabled={!text.trim()} />

            {result && (
              <Card style={{ borderColor: C.accent + '66' }}>
                <Label>Meal name</Label>
                <TextInput value={name} onChangeText={setName} style={{ color: C.text, fontSize: 20, fontWeight: '800', paddingVertical: 4 }} />
                <MacroPills m={result.totals} />
                <ItemList meal={result} />
                {mode !== 'library' && <Button title={actionLabel} onPress={() => use(finalMeal(result))} />}
                <Button variant="secondary" title="Save as custom meal" onPress={() => save(result)} />
              </Card>
            )}
          </>
        ) : (
          <>
            {customMeals.length === 0 && (
              <Card>
                <H2>No custom meals yet</H2>
                <P dim>Describe your go-to meals once, save them, and reuse them with one tap.</P>
                <Button small variant="secondary" title="Describe a meal" onPress={() => setTab('describe')} />
              </Card>
            )}
            {customMeals.map((m) => (
              <SavedMeal key={m.id} m={m} actionLabel={mode !== 'library' ? actionLabel : undefined} onUse={() => use({ ...m, id: `${m.id}-${Date.now()}` })} onDelete={() => deleteCustomMeal(m.id)} />
            ))}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SavedMeal({ m, actionLabel, onUse, onDelete }: { m: Meal; actionLabel?: string; onUse: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Pressable onPress={() => setOpen((o) => !o)} style={{ gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2 style={{ flex: 1 }}>{m.name}</H2>
          <Text style={{ color: C.faint }}>{open ? '▲' : '▼'}</Text>
        </Row>
        <MacroPills m={m.totals} />
      </Pressable>
      {open && <ItemList meal={m} />}
      <Row>
        {actionLabel && <Button small title={actionLabel} onPress={onUse} style={{ flex: 1 }} />}
        <Button small variant="danger" title="Delete" onPress={onDelete} />
      </Row>
    </Card>
  );
}

