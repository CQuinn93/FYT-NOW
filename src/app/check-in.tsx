import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, TextInput } from '@/components/Text';
import { Button, C, Card, Field, H1, IconBadge, P, Row } from '@/components/ui';
import { checkInForWeek, newCheckInId, planWeekOf, POSES, weekLabel } from '@/lib/checkins';
import { prettyDate, todayISO } from '@/lib/dates';
import { kgToLb, lbToKg } from '@/lib/nutrition';
import { persistPhoto, photoUri } from '@/lib/photos';
import { useStore } from '@/lib/store';
import type { CheckIn, Pose } from '@/lib/types';

const web = Platform.OS === 'web';

type Slot = { ref?: string; asset?: ImagePicker.ImagePickerAsset };

export default function CheckInScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { profile, checkIns, saveCheckIn, saveProfile } = useStore();
  const today = todayISO();
  const week = profile ? planWeekOf(profile.planStart, today) : 0;
  const existing = id ? checkIns.find((c) => c.id === id) : checkInForWeek(checkIns, week);
  const isBaseline = !checkIns.length || existing?.id === checkIns[0]?.id;
  const imperial = profile?.units === 'imperial';

  const [slots, setSlots] = useState<Record<Pose, Slot>>(() => ({
    front: { ref: existing?.photos.front },
    side: { ref: existing?.photos.side },
    back: { ref: existing?.photos.back },
  }));
  const lastWeight = existing?.weightKg ?? checkIns[checkIns.length - 1]?.weightKg ?? profile?.weightKg;
  const [weight, setWeight] = useState(lastWeight ? String(Math.round((imperial ? kgToLb(lastWeight) : lastWeight) * 10) / 10) : '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [saving, setSaving] = useState(false);

  if (!profile) return null;

  const pick = async (pose: Pose, source: 'camera' | 'library') => {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: web ? 0.5 : 0.8, allowsEditing: true, aspect: [3, 4], base64: web };
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera access needed', 'Allow camera access in Settings to take your progress photos.', [
          { text: 'Not now', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
    }
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (!res.canceled && res.assets[0]) setSlots((s) => ({ ...s, [pose]: { asset: res.assets[0] } }));
  };

  const choose = (pose: Pose) => {
    if (web) return pick(pose, 'library');
    Alert.alert(`${POSES.find((p) => p.key === pose)?.label} photo`, undefined, [
      { text: 'Take photo', onPress: () => pick(pose, 'camera') },
      { text: 'Choose from library', onPress: () => pick(pose, 'library') },
      ...(slots[pose].ref || slots[pose].asset ? [{ text: 'Remove', style: 'destructive' as const, onPress: () => setSlots((s) => ({ ...s, [pose]: {} })) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  const w = parseFloat(weight);
  const weightKg = isNaN(w) ? undefined : imperial ? lbToKg(w) : w;
  const weightInvalid = weight !== '' && (weightKg === undefined || weightKg < 35 || weightKg > 250);
  const hasFront = !!(slots.front.ref || slots.front.asset);

  const save = async () => {
    setSaving(true);
    try {
      const cid = existing?.id ?? newCheckInId();
      const photos: CheckIn['photos'] = {};
      for (const { key } of POSES) {
        const s = slots[key];
        if (s.asset) photos[key] = await persistPhoto(s.asset, `${cid}-${key}-${Date.now()}`);
        else if (s.ref) photos[key] = s.ref;
      }
      saveCheckIn({ id: cid, date: existing?.date ?? today, week: existing?.week ?? week, photos, weightKg: weightKg ? Math.round(weightKg * 10) / 10 : undefined, note: note.trim() || undefined });
      // The latest weigh-in keeps calorie targets accurate.
      const newest = !checkIns.some((c) => c.id !== cid && c.date > (existing?.date ?? today));
      if (weightKg && newest && Math.abs(weightKg - profile.weightKg) >= 0.1) await saveProfile({ ...profile, weightKg });
      router.back();
    } catch {
      Alert.alert('Couldn’t save photos', 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 130, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 8 }}>
          <Text style={{ color: C.accent, fontSize: 13, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' }}>
            {weekLabel(existing?.week ?? week)} · {prettyDate(existing?.date ?? today)}
          </Text>
          <H1>{isBaseline ? 'Your starting photos' : 'Weekly check-in'}</H1>
          <P dim>{isBaseline ? 'Every future check-in is compared side by side with these, so take them somewhere you can repeat.' : 'Take the same three photos as last time. We’ll line them up next to your starting photos.'}</P>
        </View>

        <Row gap={10} style={{ alignItems: 'stretch' }}>
          {POSES.map((p) => {
            const s = slots[p.key];
            const uri = s.asset?.uri ?? (s.ref ? photoUri(s.ref) : undefined);
            return (
              <Pressable
                key={p.key}
                onPress={() => choose(p.key)}
                accessibilityRole="button"
                accessibilityLabel={`${p.label} photo${uri ? ', tap to change' : ''}`}
                style={({ pressed }) => ({ flex: 1, gap: 8, opacity: pressed ? 0.8 : 1 })}
              >
                <View style={{ aspectRatio: 3 / 4, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: uri ? C.borderStrong : C.border, borderStyle: uri ? 'solid' : 'dashed', alignItems: 'center', justifyContent: 'center' }}>
                  {uri ? (
                    <>
                      <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      <View style={{ position: 'absolute', right: 6, bottom: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: '#000000AA', alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="camera-reverse-outline" size={14} color={C.text} />
                      </View>
                    </>
                  ) : (
                    <View style={{ alignItems: 'center', gap: 6 }}>
                      <Ionicons name="camera-outline" size={24} color={C.dim} />
                      <Text style={{ color: C.faint, fontSize: 11 }}>{p.key === 'front' ? 'Required' : 'Optional'}</Text>
                    </View>
                  )}
                </View>
                <Text style={{ color: C.text, fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{p.label}</Text>
              </Pressable>
            );
          })}
        </Row>

        <Card style={{ gap: 14 }}>
          <Row gap={12}>
            <IconBadge name="bulb-outline" size={36} />
            <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>For a fair comparison</Text>
          </Row>
          {['Same spot, same lighting, same time of day', 'Same fitted clothing each week', 'Phone at chest height, full body in frame', 'Use a 3–5 s timer or ask a friend'].map((t) => (
            <Row key={t} gap={10}>
              <Ionicons name="checkmark" size={16} color={C.accent} />
              <Text style={{ color: C.dim, fontSize: 14, flex: 1 }}>{t}</Text>
            </Row>
          ))}
        </Card>

        <Row style={{ alignItems: 'flex-start' }}>
          <Field label="Weight today" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder={imperial ? '160' : '72'} suffix={imperial ? 'lb' : 'kg'} maxLength={5} error={weightInvalid && 'Check this weight'} hint="Weigh in first thing, after the bathroom." />
        </Row>
        <View style={{ gap: 7 }}>
          <Text style={{ color: C.dim, fontSize: 13, fontWeight: '500' }}>Notes (optional)</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="How are you feeling? Energy, sleep, soreness…"
            placeholderTextColor={C.faint}
            selectionColor={C.accent}
            multiline
            style={{ backgroundColor: C.bg, borderRadius: 14, borderWidth: 1, borderColor: C.border, color: C.text, padding: 14, minHeight: 80, fontSize: 16, textAlignVertical: 'top' }}
          />
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.border }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center', gap: 8 }}>
          {!hasFront && <Text style={{ color: C.faint, fontSize: 12, textAlign: 'center' }}>Add at least a front photo to save.</Text>}
          {saving ? (
            <View style={{ paddingVertical: 16, alignItems: 'center' }}>
              <ActivityIndicator color={C.accent} />
            </View>
          ) : (
            <Button title={existing ? 'Save changes' : 'Save check-in'} icon="checkmark" onPress={save} disabled={!hasFront || weightInvalid} />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
