import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, C, Card, Chip, Field, H1, H2, Label, P, Row } from '@/components/ui';
import { DAY_SHORT, prettyDate, todayISO } from '@/lib/dates';
import { compatible, FOODS, GROUP_LABEL, type FoodGroup } from '@/lib/foods';
import { cmToFtIn, dailyTargets, ftInToCm, kgToLb, lbToKg } from '@/lib/nutrition';
import { defaultPlanStart, generatePlan, raceDate } from '@/lib/plan';
import { useStore } from '@/lib/store';
import type { Ability, DietFlag, Goal, Profile, Sex, Units, Weekday } from '@/lib/types';

const ABILITIES: { key: Ability; title: string; sub: string }[] = [
  { key: 'couch', title: 'Starting from the couch', sub: "Running for 1 minute sounds hard. Perfect — that's where we start." },
  { key: 'run_walk', title: 'I can jog a little', sub: 'A few minutes at a time with walk breaks.' },
  { key: 'run_5k', title: 'I can run 5K', sub: 'About 30 minutes without stopping.' },
  { key: 'run_10k', title: 'I can run 10K', sub: 'An hour-ish of steady running.' },
  { key: 'run_half', title: "I've run a half marathon", sub: 'Ready to build toward 42.2 km.' },
];

const DEFAULT_LIKES = ['chicken', 'eggs', 'salmon', 'greek_yogurt', 'oats', 'rice', 'pasta', 'potato', 'wholemeal_bread', 'banana', 'berries', 'broccoli', 'salad', 'peppers', 'avocado', 'peanut_butter', 'olive_oil', 'tofu', 'lentils', 'apple'];

const STEPS = ['Welcome', 'About you', 'Goal', 'Experience', 'Schedule', 'Food', 'Your plan'];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { saveProfile, profile: existing } = useStore();
  const [step, setStep] = useState(0);

  const [name, setName] = useState(existing?.name ?? '');
  const [sex, setSex] = useState<Sex>(existing?.sex ?? 'female');
  const [age, setAge] = useState(existing ? String(existing.age) : '');
  const [units, setUnits] = useState<Units>(existing?.units ?? 'metric');
  const [heightCm, setHeightCm] = useState(existing ? String(Math.round(existing.heightCm)) : '');
  const [ft, setFt] = useState('');
  const [inch, setInch] = useState('');
  const [weight, setWeight] = useState(existing ? String(Math.round(existing.weightKg)) : '');
  const [goal, setGoal] = useState<Goal>(existing?.goal ?? 'maintain');
  const [stepGoal, setStepGoal] = useState(existing?.dailyStepGoal ?? 8000);
  const [ability, setAbility] = useState<Ability>(existing?.ability ?? 'couch');
  const [runDays, setRunDays] = useState<Weekday[]>(existing?.runDays ?? [1, 3, 5]);
  const [longRunDay, setLongRunDay] = useState<Weekday>(existing?.longRunDay ?? 5);
  const [gym, setGym] = useState<0 | 1 | 2>(existing?.gymPerWeek ?? 2);
  const [diet, setDiet] = useState<DietFlag[]>(existing?.diet ?? []);
  const [liked, setLiked] = useState<string[]>(existing?.likedFoods ?? DEFAULT_LIKES);
  const [dislikes, setDislikes] = useState(existing?.dislikedText ?? '');

  const switchUnits = (u: Units) => {
    if (u === units) return;
    if (u === 'imperial') {
      const cm = parseFloat(heightCm);
      if (cm) {
        const { ft: f, inch: i } = cmToFtIn(cm);
        setFt(String(f));
        setInch(String(i));
      }
      const kg = parseFloat(weight);
      if (kg) setWeight(String(Math.round(kgToLb(kg))));
    } else {
      const cm = ftInToCm(parseFloat(ft) || 0, parseFloat(inch) || 0);
      if (cm > 0) setHeightCm(String(Math.round(cm)));
      const lb = parseFloat(weight);
      if (lb) setWeight(String(Math.round(lbToKg(lb))));
    }
    setUnits(u);
  };

  const metric = useMemo(() => {
    const h = units === 'metric' ? parseFloat(heightCm) : ftInToCm(parseFloat(ft) || 0, parseFloat(inch) || 0);
    const w = units === 'metric' ? parseFloat(weight) : lbToKg(parseFloat(weight));
    return { heightCm: h, weightKg: w };
  }, [units, heightCm, ft, inch, weight]);

  const draft: Profile = {
    name: name.trim() || 'Runner',
    sex,
    age: parseInt(age, 10) || 30,
    heightCm: metric.heightCm || 170,
    weightKg: metric.weightKg || 70,
    units,
    goal,
    ability,
    runDays: [...runDays].sort() as Weekday[],
    longRunDay: runDays.includes(longRunDay) ? longRunDay : (Math.max(...runDays) as Weekday),
    gymPerWeek: gym,
    dailyStepGoal: Math.max(8000, stepGoal),
    diet,
    likedFoods: liked,
    dislikedText: dislikes,
    planStart: existing?.planStart ?? defaultPlanStart(),
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  const valid = [
    true,
    !!name.trim() && +age >= 14 && +age <= 90 && metric.heightCm > 120 && metric.heightCm < 230 && metric.weightKg > 35 && metric.weightKg < 250,
    true,
    true,
    runDays.length >= 3 && runDays.length <= 5,
    liked.length >= 6,
    true,
  ][step];

  const finish = async () => {
    await saveProfile(draft);
    router.replace('/today');
  };

  const toggleDay = (d: Weekday) => setRunDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : p.length >= 5 ? p : [...p, d]));
  const toggleDiet = (d: DietFlag) =>
    setDiet((p) => {
      const next = p.includes(d) ? p.filter((x) => x !== d) : [...p, d];
      if (d === 'vegan' && next.includes('vegan') && !next.includes('vegetarian')) next.push('vegetarian');
      return next;
    });
  const toggleFood = (id: string) => setLiked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 20 }}>
        <Row gap={6}>
          {STEPS.map((_, i) => (
            <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.accent : C.card2 }} />
          ))}
        </Row>
        <Label style={{ marginTop: 10 }}>
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </Label>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 140, maxWidth: 640, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <View style={{ gap: 18, paddingTop: 40 }}>
            <Text style={{ color: C.accent, fontSize: 56, fontWeight: '900', letterSpacing: -2 }}>FYT</Text>
            <H1>From the couch to 42.2 km.</H1>
            <P dim>
              A progressive running plan, strength work that keeps you injury-free, and a fuel plan that adapts every day to your steps and your training. All stored privately on your phone.
            </P>
            <Card style={{ gap: 14 }}>
              {[
                ['🏃', 'A plan that starts exactly where you are'],
                ['🔥', 'Daily calories = body + 8,000 steps + today’s session'],
                ['🥗', 'Meal plans from foods you actually like'],
                ['✨', 'Describe any meal in plain English — AI does the maths'],
              ].map(([e, t]) => (
                <Row key={t}>
                  <Text style={{ fontSize: 20 }}>{e}</Text>
                  <P style={{ flex: 1 }}>{t}</P>
                </Row>
              ))}
            </Card>
          </View>
        )}

        {step === 1 && (
          <>
            <H1>About you</H1>
            <P dim>Used to calculate your energy needs. Never leaves your device.</P>
            <Field label="First name" value={name} onChangeText={setName} placeholder="Alex" autoCapitalize="words" />
            <View style={{ gap: 8 }}>
              <Label>Sex (for metabolic rate)</Label>
              <Row>
                <Chip label="Female" selected={sex === 'female'} onPress={() => setSex('female')} />
                <Chip label="Male" selected={sex === 'male'} onPress={() => setSex('male')} />
              </Row>
            </View>
            <View style={{ gap: 8 }}>
              <Label>Units</Label>
              <Row>
                <Chip label="Metric (kg, cm)" selected={units === 'metric'} onPress={() => switchUnits('metric')} />
                <Chip label="Imperial (lb, ft)" selected={units === 'imperial'} onPress={() => switchUnits('imperial')} />
              </Row>
            </View>
            <Row style={{ alignItems: 'flex-start' }}>
              <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="32" suffix="yrs" />
              <Field label="Weight" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder={units === 'metric' ? '72' : '160'} suffix={units === 'metric' ? 'kg' : 'lb'} />
            </Row>
            {units === 'metric' ? (
              <Field label="Height" value={heightCm} onChangeText={setHeightCm} keyboardType="number-pad" placeholder="172" suffix="cm" />
            ) : (
              <Row style={{ alignItems: 'flex-start' }}>
                <Field label="Height" value={ft} onChangeText={setFt} keyboardType="number-pad" placeholder="5" suffix="ft" />
                <Field label=" " value={inch} onChangeText={setInch} keyboardType="number-pad" placeholder="8" suffix="in" />
              </Row>
            )}
          </>
        )}

        {step === 2 && (
          <>
            <H1>What’s your body goal?</H1>
            <P dim>Your running needs fuel — we never cut hard on long-run days.</P>
            {(
              [
                ['lose', 'Lose fat', 'Moderate deficit (max 500 kcal), higher protein to protect muscle.'],
                ['maintain', 'Maintain & perform', 'Eat to fuel training. Best for first-time marathoners.'],
                ['gain', 'Build muscle', 'Small surplus to support strength work.'],
              ] as [Goal, string, string][]
            ).map(([k, t, sub]) => (
              <Card key={k} onPress={() => setGoal(k)} style={goal === k && { borderColor: C.accent }}>
                <H2 style={goal === k && { color: C.accent }}>{t}</H2>
                <P dim>{sub}</P>
              </Card>
            ))}
            <Card>
              <Label>Daily step minimum</Label>
              <P dim>8,000 steps a day is compulsory in FYT — it’s built into your calories. Raise it if you’re naturally more active.</P>
              <Row style={{ justifyContent: 'space-between' }}>
                <Button small variant="secondary" title="−1,000" onPress={() => setStepGoal((s) => Math.max(8000, s - 1000))} disabled={stepGoal <= 8000} />
                <Text style={{ color: C.text, fontSize: 26, fontWeight: '800' }}>{stepGoal.toLocaleString()}</Text>
                <Button small variant="secondary" title="+1,000" onPress={() => setStepGoal((s) => Math.min(20000, s + 1000))} />
              </Row>
            </Card>
          </>
        )}

        {step === 3 && (
          <>
            <H1>Where are you starting?</H1>
            <P dim>Be honest — starting too far ahead is the #1 cause of beginner injuries.</P>
            {ABILITIES.map((a) => (
              <Card key={a.key} onPress={() => setAbility(a.key)} style={ability === a.key && { borderColor: C.accent }}>
                <H2 style={ability === a.key && { color: C.accent }}>{a.title}</H2>
                <P dim>{a.sub}</P>
              </Card>
            ))}
          </>
        )}

        {step === 4 && (
          <>
            <H1>Your training week</H1>
            <View style={{ gap: 10 }}>
              <Label>Run days (pick 3–5)</Label>
              <Row style={{ flexWrap: 'wrap' }} gap={8}>
                {DAY_SHORT.map((d, i) => (
                  <Chip key={d} label={d} selected={runDays.includes(i as Weekday)} onPress={() => toggleDay(i as Weekday)} />
                ))}
              </Row>
              <P dim style={{ fontSize: 13 }}>
                {runDays.length} runs/week. {runDays.length === 3 ? 'Great for beginners — recovery days are when you get fitter.' : runDays.length >= 5 ? 'High frequency: one run will always be a gentle recovery jog.' : 'A solid balance of volume and recovery.'}
              </P>
            </View>
            <View style={{ gap: 10 }}>
              <Label>Long run day</Label>
              <Row style={{ flexWrap: 'wrap' }} gap={8}>
                {runDays
                  .slice()
                  .sort()
                  .map((d) => (
                    <Chip key={d} label={DAY_SHORT[d]} selected={draft.longRunDay === d} onPress={() => setLongRunDay(d)} color={C.carbs} />
                  ))}
              </Row>
            </View>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <Label>Strength sessions / week</Label>
                <Badge text="Recommended: 2" />
              </Row>
              <P dim>
                Runner-specific strength (hips, glutes, calves, core) cuts injury risk and keeps you running through marathon training. 25–40 min, bodyweight at first, gym later.
              </P>
              <Row>
                {[0, 1, 2].map((n) => (
                  <Chip key={n} label={n === 0 ? 'None' : `${n}×`} selected={gym === n} onPress={() => setGym(n as 0 | 1 | 2)} color={'#B98CFF'} />
                ))}
              </Row>
            </Card>
          </>
        )}

        {step === 5 && (
          <>
            <H1>What do you like to eat?</H1>
            <P dim>We’ll build your daily meal plans from these. You can always describe any other meal to the AI.</P>
            <View style={{ gap: 8 }}>
              <Label>Dietary requirements</Label>
              <Row style={{ flexWrap: 'wrap' }} gap={8}>
                {(
                  [
                    ['vegetarian', 'Vegetarian'],
                    ['vegan', 'Vegan'],
                    ['glutenFree', 'Gluten-free'],
                    ['dairyFree', 'Dairy-free'],
                  ] as [DietFlag, string][]
                ).map(([k, l]) => (
                  <Chip key={k} label={l} selected={diet.includes(k)} onPress={() => toggleDiet(k)} color={C.good} />
                ))}
              </Row>
            </View>
            {(Object.keys(GROUP_LABEL) as FoodGroup[]).map((g) => {
              const foods = FOODS.filter((f) => f.group === g && compatible(f, diet));
              if (!foods.length) return null;
              return (
                <View key={g} style={{ gap: 8 }}>
                  <Label>{GROUP_LABEL[g]}</Label>
                  <Row style={{ flexWrap: 'wrap' }} gap={8}>
                    {foods.map((f) => (
                      <Chip key={f.id} label={f.name} selected={liked.includes(f.id)} onPress={() => toggleFood(f.id)} />
                    ))}
                  </Row>
                </View>
              );
            })}
            <View style={{ gap: 6 }}>
              <Label>Anything to avoid? (allergies, dislikes)</Label>
              <TextInput
                value={dislikes}
                onChangeText={setDislikes}
                placeholder="e.g. no mushrooms, allergic to peanuts"
                placeholderTextColor={C.faint}
                multiline
                style={{ backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.border, color: C.text, padding: 14, minHeight: 70, fontSize: 16 }}
              />
            </View>
            {liked.length < 6 && <P style={{ color: C.warn }}>Pick at least 6 foods so we can build varied meals.</P>}
          </>
        )}

        {step === 6 && <Summary p={draft} />}
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: C.bg, borderTopWidth: 1, borderTopColor: C.border }}>
        <Row style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          {step > 0 && <Button variant="secondary" title="Back" onPress={() => setStep((s) => s - 1)} style={{ flex: 1 }} />}
          <Button
            title={step === 0 ? 'Get started' : step === STEPS.length - 1 ? (existing ? 'Save changes' : 'Start my journey') : 'Continue'}
            disabled={!valid}
            onPress={() => (step === STEPS.length - 1 ? finish() : setStep((s) => s + 1))}
            style={{ flex: 2 }}
          />
        </Row>
      </View>
    </KeyboardAvoidingView>
  );
}

function Summary({ p }: { p: Profile }) {
  const plan = useMemo(() => generatePlan(p), [p]);
  const race = raceDate(plan);
  const firstRun = plan[0]?.sessions.find((s) => s.kind !== 'gym');
  const longest = plan.flatMap((w) => w.sessions).filter((s) => s.kind === 'long').sort((a, b) => (b.distanceKm ?? 0) - (a.distanceKm ?? 0))[0];
  const rest = dailyTargets(p, [], null);
  const runDay = dailyTargets(p, firstRun ? [firstRun] : [], null);
  const longDay = dailyTargets(p, longest ? [longest] : [], null);
  return (
    <>
      <H1>{p.name}, here’s your plan.</H1>
      <Card style={{ borderColor: C.accent }}>
        <Label>Marathon day</Label>
        <Text style={{ color: C.accent, fontSize: 32, fontWeight: '900' }}>{race ? prettyDate(race) : '—'}</Text>
        <P dim>
          {plan.length} weeks · starts {prettyDate(p.planStart)}
          {p.planStart > todayISO() ? ' (next Monday — walk your 8k steps until then!)' : ''}
        </P>
      </Card>
      <Card>
        <Label>Week 1</Label>
        <P>{plan[0]?.focus}</P>
        {firstRun && <P dim>First session: {firstRun.title} · {firstRun.minutes} min</P>}
      </Card>
      <Card>
        <Label>Daily fuel targets</Label>
        {[
          ['Rest day', rest],
          ['Run day (week 1)', runDay],
          ['Peak long-run day', longDay],
        ].map(([l, t]) => {
          const tt = t as ReturnType<typeof dailyTargets>;
          return (
            <Row key={l as string} style={{ justifyContent: 'space-between' }}>
              <P dim>{l as string}</P>
              <P style={{ fontWeight: '700' }}>
                {tt.kcal} kcal · {tt.protein}P {tt.carbs}C {tt.fat}F
              </P>
            </Row>
          );
        })}
        <P dim style={{ fontSize: 13 }}>
          Base metabolism {rest.bmr} kcal + daily living, plus {rest.steps.toLocaleString()} steps ({rest.stepsKcal} kcal), plus each day’s session. Carbs rise automatically on big days.
        </P>
      </Card>
    </>
  );
}

