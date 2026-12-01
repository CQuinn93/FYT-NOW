import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Platform, ScrollView, Share } from 'react-native';
import { ReminderSettings } from '@/components/ReminderSettings';
import { TextInput } from '@/components/Text';
import { notify } from '@/components/meal';
import { Badge, Button, C, Card, H1, H2, Label, P, Row } from '@/components/ui';
import { DAY_SHORT, prettyDate } from '@/lib/dates';
import { EXERCISE_DATA_CREDIT } from '@/lib/exercises';
import { bmr, kgToLb, lbToKg } from '@/lib/nutrition';
import { defaultPlanStart, raceDate } from '@/lib/plan';
import { storage } from '@/lib/storage';
import { useStore } from '@/lib/store';

function confirm(title: string, msg: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${msg}`)) onYes();
  } else Alert.alert(title, msg, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', style: 'destructive', onPress: onYes }]);
}

export default function ProfileScreen() {
  const { profile, plan, apiKey, setApiKey, saveProfile, reset, reload } = useStore();
  const [keyText, setKeyText] = useState('');
  const [weightText, setWeightText] = useState('');
  const [backup, setBackup] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  if (!profile) return null;
  const imperial = profile.units === 'imperial';
  const race = raceDate(plan);

  const updateWeight = async () => {
    const v = parseFloat(weightText);
    if (!v) return;
    const kg = imperial ? lbToKg(v) : v;
    if (kg < 35 || kg > 250) return notify('That weight looks off');
    await saveProfile({ ...profile, weightKg: Math.round(kg * 10) / 10 });
    setWeightText('');
  };

  const doExport = async () => {
    const json = await storage.exportAll();
    setBackup(json);
    if (Platform.OS !== 'web') Share.share({ message: json, title: 'FYT backup' }).catch(() => {});
  };

  const doImport = async () => {
    try {
      await storage.importAll(importText.trim());
      await reload();
      setImportText('');
      notify('Backup restored');
    } catch (e) {
      notify('Import failed', String((e as Error).message ?? e));
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 14, paddingBottom: 50, maxWidth: 720, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <H1>{profile.name}</H1>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label>Body</Label>
          <Badge text={profile.goal === 'lose' ? 'Lose fat' : profile.goal === 'gain' ? 'Build muscle' : 'Maintain'} />
        </Row>
        <P>
          {profile.sex === 'male' ? 'Male' : 'Female'} · {profile.age} yrs · {imperial ? `${Math.round(kgToLb(profile.weightKg))} lb` : `${profile.weightKg} kg`} ·{' '}
          {imperial ? `${Math.floor(profile.heightCm / 30.48)}′${Math.round((profile.heightCm / 2.54) % 12)}″` : `${Math.round(profile.heightCm)} cm`}
        </P>
        <P dim style={{ fontSize: 13 }}>BMR {bmr(profile)} kcal · step minimum {profile.dailyStepGoal.toLocaleString()}/day</P>
        <Row>
          <TextInput
            value={weightText}
            onChangeText={setWeightText}
            placeholder={`Update weight (${imperial ? 'lb' : 'kg'})`}
            placeholderTextColor={C.faint}
            keyboardType="decimal-pad"
            style={{ flex: 1, backgroundColor: C.card2, color: C.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 }}
          />
          <Button small title="Save" onPress={updateWeight} disabled={!weightText} />
        </Row>
      </Card>

      <Card>
        <Label>Training</Label>
        <P>
          Runs: {profile.runDays.map((d) => DAY_SHORT[d]).join(', ')} · long run {DAY_SHORT[profile.longRunDay]}
        </P>
        <P>Strength: {profile.gymPerWeek ? `${profile.gymPerWeek}× per week` : 'none'}</P>
        <P dim style={{ fontSize: 13 }}>
          Started {prettyDate(profile.planStart)} · {plan.length} weeks · marathon {race ? prettyDate(race) : '—'}
        </P>
        <Row>
          <Button small variant="secondary" title="Edit profile & plan" onPress={() => router.push('/onboarding')} style={{ flex: 1 }} />
          <Button
            small
            variant="secondary"
            title="Restart plan"
            onPress={() => confirm('Restart plan?', 'Your plan restarts from week 1 today, and any rearranged or cancelled sessions are cleared. Logs and check-ins are kept.', () => saveProfile({ ...profile, planStart: defaultPlanStart() }))}
            style={{ flex: 1 }}
          />
        </Row>
      </Card>

      <Label>Reminders</Label>
      <ReminderSettings />

      <Label>Exercise library</Label>
      <ExerciseLibraryCard />

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <H2>AI assistant</H2>
          <Badge text={apiKey ? 'Connected' : 'Offline mode'} color={apiKey ? C.good : C.warn} />
        </Row>
        <P dim style={{ fontSize: 14 }}>
          Powers plain-English meal logging, custom meals and AI day plans. Add your Anthropic API key (console.anthropic.com). It’s stored {Platform.OS === 'web' ? 'in this browser only' : 'in the iOS Keychain'} and only sent to Anthropic.
        </P>
        {apiKey ? (
          <Row>
            <P style={{ flex: 1 }}>Key ••••{apiKey.slice(-4)}</P>
            <Button small variant="danger" title="Remove" onPress={() => setApiKey(null)} />
          </Row>
        ) : (
          <Row>
            <TextInput
              value={keyText}
              onChangeText={setKeyText}
              placeholder="sk-ant-…"
              placeholderTextColor={C.faint}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              style={{ flex: 1, backgroundColor: C.card2, color: C.text, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 16 }}
            />
            <Button
              small
              title="Save"
              disabled={keyText.trim().length < 20}
              onPress={async () => {
                await setApiKey(keyText.trim());
                setKeyText('');
              }}
            />
          </Row>
        )}
      </Card>

      <Card>
        <H2>Your data</H2>
        <P dim style={{ fontSize: 14 }}>
          Everything is stored on this device. Export a backup to move between your phone and the web companion.
        </P>
        <Button small variant="secondary" title="Export backup" onPress={doExport} />
        {backup && (
          <TextInput value={backup} multiline editable={false} selectTextOnFocus style={{ backgroundColor: C.card2, color: C.dim, borderRadius: 12, padding: 10, fontSize: 11, maxHeight: 140 }} />
        )}
        <TextInput
          value={importText}
          onChangeText={setImportText}
          placeholder="Paste a backup here to restore"
          placeholderTextColor={C.faint}
          multiline
          style={{ backgroundColor: C.card2, color: C.text, borderRadius: 12, padding: 12, fontSize: 13, minHeight: 60 }}
        />
        <Button small variant="secondary" title="Restore backup" onPress={doImport} disabled={!importText.trim()} />
        <Button
          small
          variant="danger"
          title="Delete all data"
          onPress={() =>
            confirm('Delete everything?', 'Profile, plan progress, meals and logs will be erased from this device.', async () => {
              await reset();
              router.replace('/onboarding');
            })
          }
        />
      </Card>
      <P dim style={{ fontSize: 12, textAlign: 'center' }}>FYT v0.1 · Not medical advice. Check with a doctor before starting a new training programme.</P>
    </ScrollView>
  );
}

function ExerciseLibraryCard() {
  const { customWorkouts } = useStore();
  return (
    <Card>
      <H2>Exercises & workouts</H2>
      <P dim style={{ fontSize: 14 }}>
        870+ exercises with step-by-step instructions and images — swap any exercise for one that works the same muscle, or build your own workouts. Works offline.
      </P>
      <Button small variant="secondary" title={customWorkouts.length ? `My workouts (${customWorkouts.length})` : 'Create my own workouts'} icon="barbell-outline" onPress={() => router.push('/my-workouts')} />
      <P dim style={{ fontSize: 12 }}>{EXERCISE_DATA_CREDIT}</P>
    </Card>
  );
}
