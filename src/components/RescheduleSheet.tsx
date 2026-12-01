// Bottom sheet for rearranging or cancelling a session (missed, or can't make it).
import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { allSessions, rescheduleOptions } from '@/lib/plan';
import { DAY_SHORT, fromISO, prettyDate, todayISO, weekday } from '@/lib/dates';
import { useStore } from '@/lib/store';
import type { Session } from '@/lib/types';
import { Text } from './Text';
import { Button, C, Label, P, Row } from './ui';

export function RescheduleSheet({ session, onClose }: { session: Session | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { plan, changeSession } = useStore();
  const today = todayISO();
  if (!session) return null;

  const missed = session.date < today && session.status !== 'skipped';
  const options = rescheduleOptions(plan, session, today);
  const original = session.originalDate ?? session.date;
  const changed = session.status === 'moved' || session.status === 'skipped';
  const nextLong = session.kind === 'long' ? allSessions(plan).find((s) => s.kind === 'long' && s.week === session.week + 1) : undefined;

  const move = (to: string) => {
    changeSession(session.id, to === original ? null : { type: 'moved', to, at: new Date().toISOString() });
    onClose();
  };
  const cancel = () => {
    changeSession(session.id, { type: 'skipped', at: new Date().toISOString() });
    onClose();
  };
  const restore = () => {
    changeSession(session.id, null);
    onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: '#000000AA' }} onPress={onClose} accessibilityLabel="Close" />
      <View style={{ backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: C.border, paddingHorizontal: 20, paddingTop: 10, paddingBottom: insets.bottom + 18, maxHeight: '85%' }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.borderStrong, marginBottom: 14 }} />
        <ScrollView contentContainerStyle={{ gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
          <View style={{ gap: 4 }}>
            <Text style={{ color: missed ? C.warn : C.accent, fontSize: 13, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' }}>
              {missed ? `Missed · ${prettyDate(session.date)}` : session.status === 'skipped' ? 'Cancelled' : prettyDate(session.date)}
            </Text>
            <Text style={{ color: C.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.4 }}>{missed ? 'Life happens. What now?' : session.status === 'skipped' ? session.title : `Can’t make ${session.title.toLowerCase()}?`}</Text>
            <P dim style={{ fontSize: 14 }}>
              {missed ? `${session.title} didn’t get done. Move it to another day this week, or cancel it — your plan adjusts either way.` : 'Move it to another day this week or cancel it for this week. Your plan adjusts either way.'}
            </P>
          </View>

          {session.status !== 'skipped' && (
            <View style={{ gap: 8 }}>
              <Label>Move to</Label>
              {options.length ? (
                options.map((o) => (
                  <Pressable
                    key={o.date}
                    onPress={() => move(o.date)}
                    accessibilityRole="button"
                    style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.bg, opacity: pressed ? 0.8 : 1 })}
                  >
                    <View style={{ width: 44, alignItems: 'center' }}>
                      <Text style={{ color: C.dim, fontSize: 11, fontWeight: '600' }}>{o.date === today ? 'TODAY' : DAY_SHORT[weekday(o.date)].toUpperCase()}</Text>
                      <Text style={{ color: C.text, fontSize: 20, fontWeight: '700' }}>{fromISO(o.date).getDate()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{prettyDate(o.date)}</Text>
                      <Text style={{ color: C.faint, fontSize: 13 }}>{o.date === original ? 'Original day' : o.note}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={C.faint} />
                  </Pressable>
                ))
              ) : (
                <P dim style={{ fontSize: 14 }}>No free days left in this plan week.</P>
              )}
            </View>
          )}

          {session.status !== 'skipped' && (
            <View style={{ gap: 8 }}>
              <Button variant="danger" title="Cancel for this week" icon="close-circle-outline" onPress={cancel} />
              {nextLong?.distanceKm && session.distanceKm && nextLong.distanceKm > session.distanceKm ? (
                <Row gap={8} style={{ alignItems: 'flex-start' }}>
                  <Ionicons name="information-circle-outline" size={16} color={C.faint} style={{ marginTop: 1 }} />
                  <Text style={{ color: C.faint, fontSize: 12, flex: 1, lineHeight: 17 }}>Next week’s long run will be held at {session.distanceKm} km instead of {nextLong.distanceKm} km, so you build back safely.</Text>
                </Row>
              ) : null}
            </View>
          )}

          {changed && <Button variant="secondary" title={`Restore to ${prettyDate(original)}`} icon="arrow-undo-outline" onPress={restore} />}
          <Button variant="ghost" title={missed ? 'Decide later' : 'Keep as planned'} onPress={onClose} />
        </ScrollView>
      </View>
    </Modal>
  );
}
