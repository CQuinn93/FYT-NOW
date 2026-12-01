// Exercise details: start/finish images, muscles, equipment and step-by-step instructions.
import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EXERCISE_DATA_CREDIT, imageUrl, muscleLabel, type ExerciseInfo } from '@/lib/exercises';
import { Text } from './Text';
import { Badge, Button, C, Label } from './ui';

export function ExerciseThumb({ images, size = 48 }: { images?: string[]; size?: number }) {
  const first = images?.[0];
  return (
    <View style={{ width: size, height: size, borderRadius: 10, overflow: 'hidden', backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
      {first ? <Image source={{ uri: imageUrl(first) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityIgnoresInvertColors /> : <Ionicons name="barbell-outline" size={size * 0.42} color={C.faint} />}
    </View>
  );
}

export function ExerciseDetail({ info, onClose, actionLabel, onAction }: { info: ExerciseInfo | null; onClose: () => void; actionLabel?: string; onAction?: () => void }) {
  const insets = useSafeAreaInsets();
  if (!info) return null;
  const steps = (info.instructions ?? '').split('\n').filter(Boolean);
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + (onAction ? 110 : 30), maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '700', flex: 1, letterSpacing: -0.4 }}>{info.name}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={10} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="close" size={20} color={C.text} />
            </Pressable>
          </View>

          {info.images?.length ? (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {info.images.slice(0, 2).map((p, i) => (
                <View key={p} style={{ flex: 1, gap: 6 }}>
                  <View style={{ aspectRatio: 1, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card2 }}>
                    <Image source={{ uri: imageUrl(p) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" accessibilityLabel={`${info.name}, ${i === 0 ? 'start' : 'finish'} position`} />
                  </View>
                  <Text style={{ color: C.faint, fontSize: 12, textAlign: 'center' }}>{i === 0 ? 'Start' : 'Finish'}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Badge text={muscleLabel(info.muscle)} />
            {info.secondary?.map((m) => <Badge key={m} text={muscleLabel(m)} color={C.dim} />)}
            {info.level ? <Badge text={info.level} color={C.dim} /> : null}
          </View>
          {info.equipment ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name="barbell-outline" size={16} color={C.dim} />
              <Text style={{ color: C.dim, fontSize: 14, textTransform: 'capitalize' }}>{info.equipment}</Text>
            </View>
          ) : null}

          {info.tip ? (
            <View style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.accentSoft }}>
              <Ionicons name="flash" size={16} color={C.accent} style={{ marginTop: 2 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: C.accent, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }}>RUNNER TIP</Text>
                <Text style={{ color: C.text, fontSize: 14, lineHeight: 20 }}>{info.tip}</Text>
              </View>
            </View>
          ) : null}

          {steps.length ? (
            <View style={{ gap: 10 }}>
              <Label>How to do it</Label>
              {steps.map((s, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                    <Text style={{ color: C.accent, fontSize: 12, fontWeight: '700' }}>{i + 1}</Text>
                  </View>
                  <Text style={{ color: C.text, fontSize: 15, lineHeight: 22, flex: 1 }}>{s}</Text>
                </View>
              ))}
            </View>
          ) : null}
          {info.dbId ? <Text style={{ color: C.faint, fontSize: 11 }}>{EXERCISE_DATA_CREDIT}</Text> : null}
        </ScrollView>
        {onAction && (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingBottom: insets.bottom + 16, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.border }}>
            <Button title={actionLabel ?? 'Use this exercise'} icon="checkmark" onPress={onAction} />
          </View>
        )}
      </View>
    </Modal>
  );
}
