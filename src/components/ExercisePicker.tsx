// Full-height sheet to find an exercise: FYT's runner-friendly picks first, then the full
// bundled free-exercise-db library. In "swap" mode it opens filtered to the same muscle.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MUSCLES, muscleLabel, searchLibrary, type ExerciseInfo } from '@/lib/exercises';
import type { Muscle } from '@/lib/types';
import { ExerciseDetail, ExerciseThumb } from './ExerciseDetail';
import { Text, TextInput } from './Text';
import { C, Label } from './ui';

export function ExercisePicker({
  visible,
  title,
  muscle: initialMuscle,
  exclude = [],
  onPick,
  onClose,
}: {
  visible: boolean;
  title: string;
  muscle?: Muscle | null;
  exclude?: string[];
  onPick: (e: ExerciseInfo) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [muscle, setMuscle] = useState<Muscle | null>(initialMuscle ?? null);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<ExerciseInfo | null>(null);

  // Reset filters each time the sheet opens.
  const [openedFor, setOpenedFor] = useState<string | null>(null);
  const openKey = visible ? `${title}|${initialMuscle ?? ''}` : null;
  if (openKey !== openedFor) {
    setOpenedFor(openKey);
    if (visible) {
      setMuscle(initialMuscle ?? null);
      setQuery('');
    }
  }

  const results = useMemo(() => {
    if (!visible) return { picks: [], more: [], total: 0 };
    const ex = new Set(exclude.map((n) => n.toLowerCase()));
    const r = searchLibrary(muscle, query);
    const keep = (e: ExerciseInfo) => !ex.has(e.name.toLowerCase());
    return { picks: r.picks.filter(keep), more: r.more.filter(keep), total: r.total };
  }, [visible, muscle, query, exclude]);
  const shown = results.picks.length + results.more.length;

  const choose = (e: ExerciseInfo) => {
    setPreview(null);
    onPick(e);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 16 }}>
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: C.text, fontSize: 20, fontWeight: '700', flex: 1 }} numberOfLines={1}>
              {title}
            </Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={20} color={C.text} />
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.border, paddingHorizontal: 12 }}>
            <Ionicons name="search" size={18} color={C.faint} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search name or equipment"
              placeholderTextColor={C.faint}
              selectionColor={C.accent}
              autoCorrect={false}
              style={{ flex: 1, color: C.text, fontSize: 16, paddingVertical: 12 }}
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={18} color={C.faint} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }} style={{ flexGrow: 0, flexShrink: 0 }}>
          <MuscleChip label="All" on={!muscle} onPress={() => setMuscle(null)} />
          {MUSCLES.map((m) => (
            <MuscleChip key={m.key} label={m.label} on={muscle === m.key} onPress={() => setMuscle(m.key)} />
          ))}
        </ScrollView>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 30, gap: 8 }} keyboardShouldPersistTaps="handled">
          {initialMuscle && muscle === initialMuscle ? <Text style={{ color: C.dim, fontSize: 13 }}>Alternatives that work the same muscle ({muscleLabel(initialMuscle)}).</Text> : null}
          {results.picks.length > 0 && <Label style={{ marginTop: 4 }}>FYT picks for runners</Label>}
          {results.picks.map((e) => (
            <Row key={`f-${e.name}`} e={e} onPress={() => choose(e)} onInfo={() => setPreview(e)} />
          ))}
          {results.more.length > 0 && <Label style={{ marginTop: 10 }}>Exercise library</Label>}
          {results.more.map((e) => (
            <Row key={`d-${e.dbId}`} e={e} onPress={() => choose(e)} onInfo={() => setPreview(e)} />
          ))}
          {results.total > shown ? (
            <Text style={{ color: C.faint, fontSize: 12, textAlign: 'center', marginTop: 6 }}>
              Showing {shown} of {results.total}. Search or pick a muscle to narrow it down.
            </Text>
          ) : null}
          {!shown ? <Text style={{ color: C.faint, fontSize: 14, marginTop: 10 }}>No matches.</Text> : null}
        </ScrollView>
      </View>
      <ExerciseDetail info={preview} onClose={() => setPreview(null)} actionLabel={title.startsWith('Swap') ? 'Swap to this' : 'Add this exercise'} onAction={() => preview && choose(preview)} />
    </Modal>
  );
}

function MuscleChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={{ paddingVertical: 8, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, borderColor: on ? C.accent : C.border, backgroundColor: on ? C.accentSoft : C.card }}>
      <Text style={{ color: on ? C.accent : C.text, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

function Row({ e, onPress, onInfo }: { e: ExerciseInfo; onPress: () => void; onInfo: () => void }) {
  // Two sibling buttons (not nested) so screen readers and the web get valid, separate targets.
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Choose ${e.name}`} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, opacity: pressed ? 0.8 : 1 })}>
        <ExerciseThumb images={e.images} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }} numberOfLines={1}>
            {e.name}
          </Text>
          <Text style={{ color: C.faint, fontSize: 12, textTransform: 'capitalize' }} numberOfLines={1}>
            {muscleLabel(e.muscle)}
            {e.equipment ? ` · ${e.equipment}` : ''}
            {e.level ? ` · ${e.level}` : ''}
          </Text>
        </View>
      </Pressable>
      <Pressable onPress={onInfo} accessibilityRole="button" accessibilityLabel={`About ${e.name}`} hitSlop={6} style={{ paddingHorizontal: 14, paddingVertical: 16 }}>
        <Ionicons name="information-circle-outline" size={22} color={C.dim} />
      </Pressable>
    </View>
  );
}
