import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '@/components/Text';
import { Badge, Button, C, Card, IconBadge, P, Row } from '@/components/ui';
import { formatTarget, muscleLabel } from '@/lib/exercises';
import { useStore } from '@/lib/store';

export default function MyWorkouts() {
  const { customWorkouts, workoutPrefs, setWorkoutPrefs } = useStore();

  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
      <P dim>Build your own strength workouts. Use one for a single session, or set it as the default for every strength session in your plan.</P>
      <Button title="Create a workout" icon="add" onPress={() => router.push('/workout-builder')} />

      <Card style={{ gap: 10, borderColor: !workoutPrefs.defaultTemplateId ? C.accent : C.border }}>
        <Row gap={12}>
          <IconBadge name="flash-outline" active={!workoutPrefs.defaultTemplateId} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>FYT plan workouts</Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>Runner-specific strength A / B, progressing with your plan</Text>
          </View>
          {!workoutPrefs.defaultTemplateId ? <Badge text="Default" /> : <Button small variant="secondary" title="Use" onPress={() => setWorkoutPrefs({ ...workoutPrefs, defaultTemplateId: undefined })} />}
        </Row>
      </Card>

      {customWorkouts.map((t) => {
        const isDefault = workoutPrefs.defaultTemplateId === t.id;
        const muscles = [...new Set(t.exercises.map((e) => muscleLabel(e.muscle)))].slice(0, 4).join(' · ');
        return (
          <Card key={t.id} onPress={() => router.push({ pathname: '/workout-builder', params: { id: t.id } })} style={{ gap: 10, borderColor: isDefault ? C.accent : C.border }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>{t.name}</Text>
                <Text style={{ color: C.faint, fontSize: 12 }}>
                  {t.exercises.length} exercises{muscles ? ` · ${muscles}` : ''}
                </Text>
              </View>
              {isDefault ? <Badge text="Default" /> : <Ionicons name="chevron-forward" size={18} color={C.faint} />}
            </Row>
            <View style={{ gap: 4 }}>
              {t.exercises.slice(0, 5).map((e) => (
                <Row key={e.key} style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: C.dim, fontSize: 14, flex: 1 }} numberOfLines={1}>
                    {e.name}
                  </Text>
                  <Text style={{ color: C.faint, fontSize: 13 }}>{formatTarget(e)}</Text>
                </Row>
              ))}
              {t.exercises.length > 5 && <Text style={{ color: C.faint, fontSize: 12 }}>+ {t.exercises.length - 5} more</Text>}
            </View>
            {!isDefault && (
              <Pressable onPress={() => setWorkoutPrefs({ ...workoutPrefs, defaultTemplateId: t.id })} accessibilityRole="button" style={{ alignSelf: 'flex-start' }}>
                <Text style={{ color: C.accent, fontSize: 13, fontWeight: '600' }}>Use for all strength sessions</Text>
              </Pressable>
            )}
          </Card>
        );
      })}
      {!customWorkouts.length && <P dim style={{ fontSize: 14, textAlign: 'center', marginTop: 10 }}>No custom workouts yet.</P>}
    </ScrollView>
  );
}
