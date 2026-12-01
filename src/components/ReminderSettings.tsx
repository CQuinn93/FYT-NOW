import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Linking, Pressable, Switch, View } from 'react-native';
import { notificationsSupported, requestNotificationPermission } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { Text } from './Text';
import { Button, C, Card, IconBadge, Row } from './ui';

const TIMES = ['06:30', '07:30', '12:00', '17:30'];
const fmt = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
};

/** Full reminder settings (Profile). `compact` shows just the enable card (onboarding). */
export function ReminderSettings({ compact }: { compact?: boolean }) {
  const { notify, setNotify } = useStore();
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!notificationsSupported)
    return compact ? null : (
      <Card>
        <Row gap={12}>
          <IconBadge name="notifications-outline" active={false} />
          <Text style={{ color: C.dim, fontSize: 14, flex: 1 }}>Reminders are available in the FYT phone app.</Text>
        </Row>
      </Card>
    );

  const enable = async () => {
    setBusy(true);
    const ok = await requestNotificationPermission();
    setBusy(false);
    setDenied(!ok);
    if (ok) await setNotify({ ...notify, enabled: true });
  };

  if (!notify.enabled)
    return (
      <Card style={{ gap: 12 }}>
        <Row gap={12}>
          <IconBadge name="notifications" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>Training reminders</Text>
            <Text style={{ color: C.dim, fontSize: 13, lineHeight: 18 }}>A heads-up on training mornings, a nudge if a session slips, and your weekly check-in.</Text>
          </View>
        </Row>
        {denied ? (
          <>
            <Text style={{ color: C.warn, fontSize: 13 }}>Notifications are turned off for FYT in Settings.</Text>
            <Button small variant="secondary" title="Open Settings" icon="settings-outline" onPress={() => Linking.openSettings()} />
          </>
        ) : (
          <Button small={compact} variant={compact ? 'secondary' : 'primary'} title="Turn on reminders" icon="notifications" onPress={enable} loading={busy} />
        )}
      </Card>
    );

  if (compact)
    return (
      <Card>
        <Row gap={12}>
          <IconBadge name="notifications" />
          <Text style={{ color: C.text, fontSize: 15, fontWeight: '600', flex: 1 }}>Reminders on</Text>
          <Ionicons name="checkmark-circle" size={20} color={C.accent} />
        </Row>
      </Card>
    );

  return (
    <Card style={{ gap: 16 }}>
      <Toggle icon="notifications-outline" title="Reminders" sub="All FYT notifications" value={notify.enabled} onChange={(v) => setNotify({ ...notify, enabled: v })} />
      <View style={{ gap: 10 }}>
        <Text style={{ color: C.dim, fontSize: 13, fontWeight: '500' }}>Training-day reminder</Text>
        <Row gap={8} style={{ flexWrap: 'wrap' }}>
          {TIMES.map((t) => {
            const on = notify.workoutTime === t;
            return (
              <Pressable
                key={t}
                onPress={() => setNotify({ ...notify, workoutTime: t })}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: on ? C.accent : C.border, backgroundColor: on ? C.accentSoft : C.bg }}
              >
                <Text style={{ color: on ? C.accent : C.text, fontSize: 14, fontWeight: '600' }}>{fmt(t)}</Text>
              </Pressable>
            );
          })}
        </Row>
      </View>
      <Toggle icon="moon-outline" title="Evening nudge" sub="7:30 pm if the day’s session isn’t done yet" value={notify.eveningNudge} onChange={(v) => setNotify({ ...notify, eveningNudge: v })} />
      <Toggle icon="camera-outline" title="Weekly check-in" sub="Reminds you to take your progress photos" value={notify.checkIns} onChange={(v) => setNotify({ ...notify, checkIns: v })} />
    </Card>
  );
}

function Toggle({ icon, title, sub, value, onChange }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row gap={12}>
      <Ionicons name={icon} size={20} color={C.dim} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: C.faint, fontSize: 12 }}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.accent, false: C.card2 }} thumbColor={C.text} ios_backgroundColor={C.card2} accessibilityLabel={title} />
    </Row>
  );
}
