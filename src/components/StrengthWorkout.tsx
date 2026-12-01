// The strength-session tracker: editable exercise list, a logging row per set, swaps for
// the same muscle, and switching to / saving the user's own workouts.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { newExerciseKey, newWorkoutId, toPlan, type ExerciseInfo } from '@/lib/exercises';
import { effectiveExercises, lastSetsFor, useStore } from '@/lib/store';
import type { ExercisePlan, Session, SetEntry, WorkoutTemplate } from '@/lib/types';
import { ExerciseCard } from './ExerciseCard';
import { ExercisePicker } from './ExercisePicker';
import { Text, TextInput } from './Text';
import { Badge, Button, C, Card, Label, Row } from './ui';

type Picker = { mode: 'swap'; key: string } | { mode: 'add' } | null;
const fresh = (list: ExercisePlan[]) => list.map((e) => ({ ...e, key: newExerciseKey() }));

export function StrengthWorkout({ session }: { session: Session }) {
  const { profile, workoutLogs, saveWorkoutLog, customWorkouts, saveCustomWorkout, workoutPrefs, setWorkoutPrefs } = useStore();
  const [editing, setEditing] = useState(false);
  // `picker` keeps its last value while the sheet animates closed, so the title doesn't flicker.
  const [picker, setPickerState] = useState<Picker>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const setPicker = (p: Picker) => {
    if (p) setPickerState(p);
    setPickerOpen(!!p);
  };
  const [chooser, setChooser] = useState(false);
  const [saveName, setSaveName] = useState<string | null>(null);

  const eff = effectiveExercises(session, workoutLogs, customWorkouts, workoutPrefs);
  const log = workoutLogs[session.id];
  const exercises = eff.exercises;
  const sets = log?.sets ?? {};
  const unit = profile?.units === 'imperial' ? 'lb' : 'kg';

  const commit = (exs: ExercisePlan[], setMap: Record<string, SetEntry[]>, templateId = log?.templateId) =>
    saveWorkoutLog(session.id, { exercises: exs, sets: setMap, templateId, updatedAt: new Date().toISOString() });

  const patchExercise = (key: string, patch: Partial<ExercisePlan>) => {
    const exs = exercises.map((e) => (e.key === key ? { ...e, ...patch } : e));
    const next = { ...sets };
    if (patch.sets !== undefined && next[key]) next[key] = next[key].slice(0, patch.sets);
    commit(exs, next);
  };
  const setRow = (e: ExercisePlan, i: number, patch: Partial<SetEntry>) => {
    const rows = Array.from({ length: e.sets }, (_, k) => sets[e.key]?.[k] ?? { weight: '', value: '', done: false });
    rows[i] = { ...rows[i], ...patch };
    commit(exercises, { ...sets, [e.key]: rows });
  };
  const removeRow = (e: ExercisePlan, i: number) => {
    if (e.sets <= 1) return;
    const rows = (sets[e.key] ?? []).filter((_, k) => k !== i);
    commit(
      exercises.map((x) => (x.key === e.key ? { ...x, sets: x.sets - 1 } : x)),
      { ...sets, [e.key]: rows },
    );
  };
  const move = (key: string, dir: -1 | 1) => {
    const i = exercises.findIndex((e) => e.key === key);
    const j = i + dir;
    if (j < 0 || j >= exercises.length) return;
    const exs = [...exercises];
    [exs[i], exs[j]] = [exs[j], exs[i]];
    commit(exs, sets);
  };
  const remove = (key: string) => {
    const next = { ...sets };
    delete next[key];
    commit(
      exercises.filter((e) => e.key !== key),
      next,
    );
  };
  const pick = (info: ExerciseInfo) => {
    if (picker?.mode === 'swap') {
      const old = exercises.find((e) => e.key === picker.key);
      const swapped = toPlan(info, old && { ...old, key: newExerciseKey() });
      const next = { ...sets };
      delete next[picker.key];
      commit(
        exercises.map((e) => (e.key === picker.key ? swapped : e)),
        next,
      );
    } else commit([...exercises, toPlan(info)], sets);
    setPicker(null);
  };
  const applyTemplate = (t: WorkoutTemplate | null, everywhere: boolean) => {
    if (everywhere) setWorkoutPrefs({ ...workoutPrefs, defaultTemplateId: t?.id });
    if (t) commit(fresh(t.exercises), {}, t.id);
    else saveWorkoutLog(session.id, null);
    setChooser(false);
  };
  const saveAsTemplate = (name: string) => {
    const now = new Date().toISOString();
    const id = newWorkoutId();
    saveCustomWorkout({ id, name, exercises: fresh(exercises), createdAt: now, updatedAt: now });
    commit(exercises, sets, id);
    setSaveName(null);
  };

  const totalSets = exercises.reduce((a, e) => a + e.sets, 0);
  const doneSets = exercises.reduce((a, e) => a + (sets[e.key] ?? []).slice(0, e.sets).filter((s) => s.done).length, 0);
  const swapTarget = picker?.mode === 'swap' ? exercises.find((e) => e.key === picker.key) : undefined;

  return (
    <View style={{ gap: 12 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ gap: 4, flex: 1 }}>
          <Label>Exercises</Label>
          <Row gap={6}>
            {eff.templateName ? <Badge text={eff.templateName} icon="bookmark" /> : eff.source === 'edited' ? <Badge text="Edited" color={C.dim} icon="create" /> : <Badge text="FYT plan" color={C.dim} />}
            <Text style={{ color: C.faint, fontSize: 12 }}>
              {doneSets}/{totalSets} sets
            </Text>
          </Row>
        </View>
        <Button small variant={editing ? 'primary' : 'secondary'} title={editing ? 'Done' : 'Edit'} icon={editing ? 'checkmark' : 'create-outline'} onPress={() => setEditing((v) => !v)} />
      </Row>

      <View style={{ height: 4, borderRadius: 2, backgroundColor: C.card2, overflow: 'hidden' }}>
        <View style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%`, height: 4, backgroundColor: C.accent }} />
      </View>

      {exercises.map((e, i) => (
        <ExerciseCard
          key={e.key}
          e={e}
          index={i}
          count={exercises.length}
          editing={editing}
          sets={sets[e.key] ?? []}
          previous={lastSetsFor(e.name, workoutLogs, session.id)}
          unit={unit}
          onSwap={() => setPicker({ mode: 'swap', key: e.key })}
          onChange={(p) => patchExercise(e.key, p)}
          onRemove={() => remove(e.key)}
          onMove={(d) => move(e.key, d)}
          onSet={(k, p) => setRow(e, k, p)}
          onAddSet={() => patchExercise(e.key, { sets: Math.min(10, e.sets + 1) })}
          onRemoveSet={(k) => removeRow(e, k)}
        />
      ))}

      <Button variant="secondary" title="Add exercise" icon="add" onPress={() => setPicker({ mode: 'add' })} />
      <Row>
        <Button small variant="secondary" title="Use my workout" icon="bookmarks-outline" onPress={() => setChooser(true)} style={{ flex: 1 }} />
        <Button small variant="secondary" title="Save as mine" icon="bookmark-outline" onPress={() => setSaveName(`${session.title.replace(/ — light$/, '')} (mine)`)} style={{ flex: 1 }} disabled={!exercises.length} />
      </Row>
      {doneSets === totalSets && totalSets > 0 ? (
        <Card style={{ borderColor: C.accent, backgroundColor: '#0F1A13', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }}>
          <Ionicons name="trophy-outline" size={20} color={C.accent} />
          <Text style={{ color: C.text, fontSize: 14, flex: 1 }}>Every set logged. Mark the session complete below.</Text>
        </Card>
      ) : null}

      <ExercisePicker
        visible={pickerOpen}
        title={swapTarget ? `Swap ${swapTarget.name}` : 'Add exercise'}
        muscle={swapTarget?.muscle ?? null}
        exclude={exercises.map((e) => e.name)}
        onPick={pick}
        onClose={() => setPicker(null)}
      />
      <TemplateChooser visible={chooser} templates={customWorkouts} currentDefault={workoutPrefs.defaultTemplateId} onApply={applyTemplate} onClose={() => setChooser(false)} />
      <NamePrompt value={saveName} onChange={setSaveName} onSave={saveAsTemplate} />
    </View>
  );
}

function TemplateChooser({ visible, templates, currentDefault, onApply, onClose }: { visible: boolean; templates: WorkoutTemplate[]; currentDefault?: string; onApply: (t: WorkoutTemplate | null, everywhere: boolean) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [everywhere, setEverywhere] = useState(false);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#000000AA' }} onPress={onClose} />
      <View style={{ backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: C.border, padding: 20, paddingBottom: insets.bottom + 18, maxHeight: '80%', gap: 14 }}>
        <Text style={{ color: C.text, fontSize: 20, fontWeight: '700' }}>Use a different workout</Text>
        <ScrollView contentContainerStyle={{ gap: 8 }}>
          {templates.map((t) => (
            <Pressable key={t.id} onPress={() => onApply(t, everywhere)} style={({ pressed }) => ({ padding: 14, borderRadius: 14, borderWidth: 1, borderColor: t.id === currentDefault ? C.accent : C.border, backgroundColor: C.bg, opacity: pressed ? 0.8 : 1, gap: 2 })}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{t.name}</Text>
                {t.id === currentDefault ? <Badge text="Default" /> : null}
              </Row>
              <Text style={{ color: C.faint, fontSize: 12 }} numberOfLines={1}>
                {t.exercises.length} exercises · {t.exercises.map((e) => e.name).join(', ')}
              </Text>
            </Pressable>
          ))}
          <Pressable onPress={() => onApply(null, everywhere)} style={({ pressed }) => ({ padding: 14, borderRadius: 14, borderWidth: 1, borderColor: !currentDefault ? C.accent : C.border, backgroundColor: C.bg, opacity: pressed ? 0.8 : 1 })}>
            <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>FYT plan workout</Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>The runner-specific session from your plan</Text>
          </Pressable>
          {!templates.length && <Text style={{ color: C.dim, fontSize: 13 }}>You haven’t created any workouts yet.</Text>}
        </ScrollView>
        <Pressable onPress={() => setEverywhere((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: everywhere }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name={everywhere ? 'checkbox' : 'square-outline'} size={22} color={everywhere ? C.accent : C.dim} />
          <Text style={{ color: C.text, fontSize: 14, flex: 1 }}>Use for all my strength sessions</Text>
        </Pressable>
        <Row>
          <Button
            small
            variant="secondary"
            title="Create a workout"
            icon="add"
            onPress={() => {
              onClose();
              router.push('/workout-builder');
            }}
            style={{ flex: 1 }}
          />
          <Button small variant="ghost" title="Cancel" onPress={onClose} />
        </Row>
      </View>
    </Modal>
  );
}

function NamePrompt({ value, onChange, onSave }: { value: string | null; onChange: (v: string | null) => void; onSave: (name: string) => void }) {
  return (
    <Modal visible={value !== null} transparent animationType="fade" onRequestClose={() => onChange(null)}>
      <View style={{ flex: 1, backgroundColor: '#000000AA', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 20, gap: 14, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
          <Text style={{ color: C.text, fontSize: 18, fontWeight: '700' }}>Save as my workout</Text>
          <TextInput
            value={value ?? ''}
            onChangeText={onChange}
            autoFocus
            selectTextOnFocus
            placeholder="Workout name"
            placeholderTextColor={C.faint}
            selectionColor={C.accent}
            style={{ color: C.text, fontSize: 16, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 }}
          />
          <Row>
            <Button small variant="ghost" title="Cancel" onPress={() => onChange(null)} style={{ flex: 1 }} />
            <Button small title="Save" onPress={() => value?.trim() && onSave(value.trim())} disabled={!value?.trim()} style={{ flex: 1 }} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}
