import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseCard } from '@/components/ExerciseCard';
import { ExercisePicker } from '@/components/ExercisePicker';
import { Text } from '@/components/Text';
import { Button, C, Field, Label, P } from '@/components/ui';
import { newExerciseKey, newWorkoutId, toPlan, type ExerciseInfo } from '@/lib/exercises';
import { useStore } from '@/lib/store';
import type { ExercisePlan } from '@/lib/types';

function confirm(title: string, msg: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${msg}`)) onYes();
  } else Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onYes }]);
}

export default function WorkoutBuilder() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { customWorkouts, saveCustomWorkout, deleteCustomWorkout, workoutPrefs, setWorkoutPrefs, profile } = useStore();
  const existing = id ? customWorkouts.find((t) => t.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [exercises, setExercises] = useState<ExercisePlan[]>(existing?.exercises ?? []);
  const [asDefault, setAsDefault] = useState(!!existing && workoutPrefs.defaultTemplateId === existing.id);
  const [picker, setPickerState] = useState<{ swap?: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const setPicker = (p: { swap?: string } | null) => {
    if (p) setPickerState(p);
    setPickerOpen(!!p);
  };

  const patch = (key: string, p: Partial<ExercisePlan>) => setExercises((xs) => xs.map((e) => (e.key === key ? { ...e, ...p } : e)));
  const move = (key: string, dir: -1 | 1) =>
    setExercises((xs) => {
      const i = xs.findIndex((e) => e.key === key);
      const j = i + dir;
      if (j < 0 || j >= xs.length) return xs;
      const out = [...xs];
      [out[i], out[j]] = [out[j], out[i]];
      return out;
    });
  const pick = (info: ExerciseInfo) => {
    if (picker?.swap) {
      setExercises((xs) => xs.map((e) => (e.key === picker.swap ? toPlan(info, { ...e, key: newExerciseKey() }) : e)));
    } else setExercises((xs) => [...xs, toPlan(info)]);
    setPicker(null);
  };

  const save = () => {
    const now = new Date().toISOString();
    const tid = existing?.id ?? newWorkoutId();
    saveCustomWorkout({ id: tid, name: name.trim(), exercises, createdAt: existing?.createdAt ?? now, updatedAt: now });
    if (asDefault) setWorkoutPrefs({ ...workoutPrefs, defaultTemplateId: tid });
    else if (workoutPrefs.defaultTemplateId === tid) setWorkoutPrefs({ ...workoutPrefs, defaultTemplateId: undefined });
    router.back();
  };

  const swapTarget = picker?.swap ? exercises.find((e) => e.key === picker.swap) : undefined;
  const canSave = !!name.trim() && exercises.length > 0;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ title: existing ? 'Edit workout' : 'New workout' }} />
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 140, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row' }}>
          <Field label="Workout name" value={name} onChangeText={setName} placeholder="e.g. Leg day" autoCapitalize="sentences" />
        </View>

        <Label style={{ marginTop: 6 }}>Exercises</Label>
        {exercises.length === 0 && <P dim style={{ fontSize: 14 }}>Add exercises from the FYT library, or search API Ninjas if you’ve added a key.</P>}
        {exercises.map((e, i) => (
          <ExerciseCard
            key={e.key}
            e={e}
            index={i}
            count={exercises.length}
            editing
            unit={profile?.units === 'imperial' ? 'lb' : 'kg'}
            onSwap={() => setPicker({ swap: e.key })}
            onChange={(p) => patch(e.key, p)}
            onRemove={() => setExercises((xs) => xs.filter((x) => x.key !== e.key))}
            onMove={(d) => move(e.key, d)}
          />
        ))}
        <Button variant="secondary" title="Add exercise" icon="add" onPress={() => setPicker({})} />

        <Pressable onPress={() => setAsDefault((v) => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: asDefault }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 }}>
          <Ionicons name={asDefault ? 'checkbox' : 'square-outline'} size={22} color={asDefault ? C.accent : C.dim} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>Use for all my strength sessions</Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>Replaces the plan’s strength workout. Sessions you’ve edited keep their changes.</Text>
          </View>
        </Pressable>

        {existing && (
          <Button
            variant="danger"
            title="Delete workout"
            icon="trash-outline"
            onPress={() =>
              confirm(`Delete “${existing.name}”?`, 'Sessions already using it keep their exercises.', () => {
                deleteCustomWorkout(existing.id);
                router.back();
              })
            }
          />
        )}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.border }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          <Button title="Save workout" icon="checkmark" onPress={save} disabled={!canSave} />
        </View>
      </View>

      <ExercisePicker visible={pickerOpen} title={swapTarget ? `Swap ${swapTarget.name}` : 'Add exercise'} muscle={swapTarget?.muscle ?? null} exclude={exercises.map((e) => e.name)} onPick={pick} onClose={() => setPicker(null)} />
    </KeyboardAvoidingView>
  );
}
