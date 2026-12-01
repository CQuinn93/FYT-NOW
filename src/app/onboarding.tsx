import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar } from '@/components/Calendar';
import { ReminderSettings } from '@/components/ReminderSettings';
import { Text, TextInput } from '@/components/Text';
import { Badge, Button, C, Card, Chip, Field, H1, IconBadge, Label, Logo, P, Row, Segmented, SelectCard, type IconName } from '@/components/ui';
import { addDays, DAY_SHORT, daysBetween, fromISO, prettyDate, todayISO, weekday } from '@/lib/dates';
import { compatible, FOODS, GROUP_LABEL, type FoodGroup } from '@/lib/foods';
import { cmToFtIn, dailyTargets, ftInToCm, kgToLb, lbToKg } from '@/lib/nutrition';
import { defaultPlanStart, generatePlan, raceDate } from '@/lib/plan';
import { useAnimValue } from '@/components/useAnimValue';
import { useStore } from '@/lib/store';
import { useConnectHealth } from '@/lib/useHealth';
import type { Ability, DietFlag, Goal, Profile, Sex, Units, Weekday } from '@/lib/types';

const ABILITIES: { key: Ability; title: string; sub: string; icon: IconName }[] = [
  { key: 'couch', title: 'Starting from the couch', sub: "Running for 1 minute sounds hard. Perfect — that's where we start.", icon: 'cafe-outline' },
  { key: 'run_walk', title: 'I can jog a little', sub: 'A few minutes at a time with walk breaks.', icon: 'walk-outline' },
  { key: 'run_5k', title: 'I can run 5K', sub: 'About 30 minutes without stopping.', icon: 'footsteps-outline' },
  { key: 'run_10k', title: 'I can run 10K', sub: 'An hour-ish of steady running.', icon: 'speedometer-outline' },
  { key: 'run_half', title: "I've run a half marathon", sub: 'Ready to build toward 42.2 km.', icon: 'trophy-outline' },
];

const GOALS: { key: Goal; title: string; sub: string; icon: IconName }[] = [
  { key: 'lose', title: 'Lose fat', sub: 'Moderate deficit (max 500 kcal), higher protein to protect muscle.', icon: 'trending-down-outline' },
  { key: 'maintain', title: 'Maintain & perform', sub: 'Eat to fuel training. Best for first-time marathoners.', icon: 'pulse-outline' },
  { key: 'gain', title: 'Build muscle', sub: 'Small surplus to support strength work.', icon: 'barbell-outline' },
];

const FEATURES: { icon: IconName; title: string; sub: string }[] = [
  { icon: 'walk-outline', title: 'A plan built around you', sub: 'Starts exactly where your fitness is today.' },
  { icon: 'flame-outline', title: 'Daily energy targets', sub: 'Body + 8,000 steps + today’s session.' },
  { icon: 'nutrition-outline', title: 'Meals you actually like', sub: 'Plans built from your favourite foods.' },
  { icon: 'sparkles-outline', title: 'AI meal logging', sub: 'Describe any meal — we do the maths.' },
];

const DEFAULT_LIKES = ['chicken', 'eggs', 'salmon', 'greek_yogurt', 'oats', 'rice', 'pasta', 'potato', 'wholemeal_bread', 'banana', 'berries', 'broccoli', 'salad', 'peppers', 'avocado', 'peanut_butter', 'olive_oil', 'tofu', 'lentils', 'apple'];

const STEPS = ['Welcome', 'About you', 'Goal', 'Experience', 'Schedule', 'Start date', 'Food', 'Your plan'];
const native = Platform.OS !== 'web';

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { saveProfile, profile: existing } = useStore();
  const [step, setStep] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  const enter = useAnimValue(0);

  const [name, setName] = useState(existing?.name ?? '');
  const [sex, setSex] = useState<Sex>(existing?.sex ?? 'female');
  const [age, setAge] = useState(existing ? String(existing.age) : '');
  const [units, setUnits] = useState<Units>(existing?.units ?? 'metric');
  const [heightCm, setHeightCm] = useState(existing ? String(Math.round(existing.heightCm)) : '');
  const [ft, setFt] = useState('');
  const [inch, setInch] = useState('');
  const [weight, setWeight] = useState(existing ? String(Math.round(existing.weightKg)) : '');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [goal, setGoal] = useState<Goal>(existing?.goal ?? 'maintain');
  const [stepGoal, setStepGoal] = useState(existing?.dailyStepGoal ?? 8000);
  const [ability, setAbility] = useState<Ability>(existing?.ability ?? 'couch');
  const [runDays, setRunDays] = useState<Weekday[]>(existing?.runDays ?? [1, 3, 5]);
  const [longRunDay, setLongRunDay] = useState<Weekday>(existing?.longRunDay ?? 5);
  const [gym, setGym] = useState<0 | 1 | 2>(existing?.gymPerWeek ?? 2);
  const [diet, setDiet] = useState<DietFlag[]>(existing?.diet ?? []);
  const [liked, setLiked] = useState<string[]>(existing?.likedFoods ?? DEFAULT_LIKES);
  const [dislikes, setDislikes] = useState(existing?.dislikedText ?? '');
  const [planStart, setPlanStart] = useState(existing?.planStart ?? defaultPlanStart());

  // Each step eases in from slightly below.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
    enter.setValue(0);
    Animated.timing(enter, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [step, enter]);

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

  const errors = {
    name: !name.trim() && 'Please enter your first name',
    age: !(+age >= 14 && +age <= 90) && 'Enter an age between 14 and 90',
    height: !(metric.heightCm > 120 && metric.heightCm < 230) && (units === 'metric' ? 'Enter a height between 120 and 230 cm' : 'Enter a height between 4′0″ and 7′6″'),
    weight: !(metric.weightKg > 35 && metric.weightKg < 250) && (units === 'metric' ? 'Enter a weight between 35 and 250 kg' : 'Enter a weight between 78 and 550 lb'),
  };
  const showErr = (k: keyof typeof errors) => (touched[k] ? errors[k] : false);
  const touch = (k: keyof typeof errors) => () => setTouched((t) => ({ ...t, [k]: true }));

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
    planStart,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };

  const valid = [true, !errors.name && !errors.age && !errors.height && !errors.weight, true, true, runDays.length >= 3 && runDays.length <= 5, true, liked.length >= 6, true][step];

  const finish = async () => {
    await saveProfile(draft);
    router.replace('/today');
  };

  const next = () => {
    if (step === 1 && !valid) {
      setTouched({ name: true, age: true, height: true, weight: true });
      return;
    }
    if (step === STEPS.length - 1) finish();
    else setStep((s) => s + 1);
  };

  const toggleDay = (d: Weekday) => setRunDays((p) => (p.includes(d) ? p.filter((x) => x !== d) : p.length >= 5 ? p : [...p, d]));
  const toggleDiet = (d: DietFlag) =>
    setDiet((p) => {
      const next = p.includes(d) ? p.filter((x) => x !== d) : [...p, d];
      if (d === 'vegan' && next.includes('vegan') && !next.includes('vegetarian')) next.push('vegetarian');
      return next;
    });
  const toggleFood = (id: string) => setLiked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const progress = step / (STEPS.length - 1);
  const ctaTitle = step === 0 ? 'Get started' : step === STEPS.length - 1 ? (existing ? 'Save changes' : 'Start my journey') : 'Continue';

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      {step > 0 && (
        <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 6 }}>
          <Row style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }} gap={14}>
            <Pressable
              onPress={() => setStep((s) => s - 1)}
              accessibilityRole="button"
              accessibilityLabel="Back"
              hitSlop={10}
              style={({ pressed }) => ({ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, opacity: pressed ? 0.7 : 1 })}
            >
              <Ionicons name="chevron-back" size={20} color={C.text} />
            </Pressable>
            <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: C.card2, overflow: 'hidden' }}>
              <View style={{ width: `${progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: C.accent }} />
            </View>
            <Text style={{ color: C.dim, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'], minWidth: 30, textAlign: 'right' }}>
              {step}/{STEPS.length - 1}
            </Text>
          </Row>
        </View>
      )}

      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 20, gap: 18, paddingTop: step === 0 ? insets.top + 28 : 16, paddingBottom: 140, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={{ gap: 18, opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>
          {step === 0 && (
            <View style={{ gap: 28 }}>
              <Logo width={150} tagline />
              <View style={{ gap: 12 }}>
                <Text style={{ color: C.text, fontSize: 36, lineHeight: 42, fontWeight: '800', letterSpacing: -1.2 }}>
                  From the couch{'\n'}to <Text style={{ color: C.accent }}>42.2 km</Text>.
                </Text>
                <P dim style={{ fontSize: 16, lineHeight: 24 }}>
                  A progressive running plan, strength work that keeps you injury-free, and fuel targets that adapt to your day.
                </P>
              </View>
              <View style={{ gap: 18 }}>
                {FEATURES.map((f) => (
                  <Row key={f.title} gap={14}>
                    <IconBadge name={f.icon} size={44} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>{f.title}</Text>
                      <Text style={{ color: C.dim, fontSize: 14 }}>{f.sub}</Text>
                    </View>
                  </Row>
                ))}
              </View>
              <PrivacyNote />
            </View>
          )}

          {step === 1 && (
            <>
              <StepHeading eyebrow="About you" title="Tell us about yourself" sub="We use this to calculate your energy needs and tailor your training plan." />

              <Section title="Personal details">
                <Field label="First name" value={name} onChangeText={setName} onBlur={touch('name')} placeholder="e.g. Alex" autoCapitalize="words" autoComplete="given-name" textContentType="givenName" returnKeyType="next" error={showErr('name')} />
                <View style={{ gap: 7 }}>
                  <Text style={{ color: C.dim, fontSize: 13, fontWeight: '500' }}>Biological sex</Text>
                  <Segmented
                    value={sex}
                    onChange={setSex}
                    options={[
                      { value: 'female', label: 'Female' },
                      { value: 'male', label: 'Male' },
                    ]}
                  />
                  <Text style={{ color: C.faint, fontSize: 12 }}>Used to estimate your resting metabolic rate.</Text>
                </View>
                <Field label="Age" value={age} onChangeText={setAge} onBlur={touch('age')} keyboardType="number-pad" placeholder="32" suffix="years" maxLength={2} error={showErr('age')} />
              </Section>

              <Section
                title="Measurements"
                right={
                  <View style={{ width: 150 }}>
                    <Segmented
                      value={units}
                      onChange={switchUnits}
                      options={[
                        { value: 'metric', label: 'kg · cm' },
                        { value: 'imperial', label: 'lb · ft' },
                      ]}
                    />
                  </View>
                }
              >
                {units === 'metric' ? (
                  <Field label="Height" value={heightCm} onChangeText={setHeightCm} onBlur={touch('height')} keyboardType="number-pad" placeholder="172" suffix="cm" maxLength={3} error={showErr('height')} />
                ) : (
                  <View style={{ gap: 7 }}>
                    <Row style={{ alignItems: 'flex-start' }}>
                      <Field label="Height" value={ft} onChangeText={setFt} onBlur={touch('height')} keyboardType="number-pad" placeholder="5" suffix="ft" maxLength={1} invalid={!!showErr('height')} />
                      <Field label=" " value={inch} onChangeText={setInch} onBlur={touch('height')} keyboardType="number-pad" placeholder="8" suffix="in" maxLength={2} invalid={!!showErr('height')} />
                    </Row>
                    {showErr('height') ? <Text style={{ color: C.bad, fontSize: 12 }}>{errors.height}</Text> : null}
                  </View>
                )}
                <Field
                  label="Weight"
                  value={weight}
                  onChangeText={setWeight}
                  onBlur={touch('weight')}
                  keyboardType="decimal-pad"
                  placeholder={units === 'metric' ? '72' : '160'}
                  suffix={units === 'metric' ? 'kg' : 'lb'}
                  maxLength={5}
                  error={showErr('weight')}
                />
              </Section>

              <PrivacyNote />
            </>
          )}

          {step === 2 && (
            <>
              <StepHeading eyebrow="Goal" title="What’s your body goal?" sub="Your running needs fuel — we never cut hard on long-run days." />
              {GOALS.map((g) => (
                <SelectCard key={g.key} title={g.title} subtitle={g.sub} icon={g.icon} selected={goal === g.key} onPress={() => setGoal(g.key)} />
              ))}
              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Label>Daily step minimum</Label>
                  <Badge text="Required" color={C.dim} />
                </Row>
                <P dim style={{ fontSize: 14, lineHeight: 20 }}>
                  8,000 steps a day is built into your calories. Raise it if you’re naturally more active.
                </P>
                <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                  <Stepper icon="remove" onPress={() => setStepGoal((s) => Math.max(8000, s - 1000))} disabled={stepGoal <= 8000} label="Decrease steps" />
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ color: C.text, fontSize: 28, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -0.5 }}>{stepGoal.toLocaleString()}</Text>
                    <Text style={{ color: C.faint, fontSize: 12 }}>steps / day</Text>
                  </View>
                  <Stepper icon="add" onPress={() => setStepGoal((s) => Math.min(20000, s + 1000))} disabled={stepGoal >= 20000} label="Increase steps" />
                </Row>
              </Card>
            </>
          )}

          {step === 3 && (
            <>
              <StepHeading eyebrow="Experience" title="Where are you starting?" sub="Be honest — starting too far ahead is the #1 cause of beginner injuries." />
              {ABILITIES.map((a) => (
                <SelectCard key={a.key} title={a.title} subtitle={a.sub} icon={a.icon} selected={ability === a.key} onPress={() => setAbility(a.key)} />
              ))}
            </>
          )}

          {step === 4 && (
            <>
              <StepHeading eyebrow="Schedule" title="Your training week" sub="Pick the days that fit your life. We’ll build the plan around them." />
              <Section title="Run days" right={<Text style={{ color: C.dim, fontSize: 13 }}>Pick 3–5</Text>}>
                <Row style={{ flexWrap: 'wrap' }} gap={8}>
                  {DAY_SHORT.map((d, i) => (
                    <Chip key={d} label={d} selected={runDays.includes(i as Weekday)} onPress={() => toggleDay(i as Weekday)} />
                  ))}
                </Row>
                <P dim style={{ fontSize: 13, lineHeight: 19 }}>
                  {runDays.length} runs/week. {runDays.length === 3 ? 'Great for beginners — recovery days are when you get fitter.' : runDays.length >= 5 ? 'High frequency: one run will always be a gentle recovery jog.' : 'A solid balance of volume and recovery.'}
                </P>
              </Section>
              <Section title="Long run day">
                <Row style={{ flexWrap: 'wrap' }} gap={8}>
                  {runDays
                    .slice()
                    .sort()
                    .map((d) => (
                      <Chip key={d} label={DAY_SHORT[d]} selected={draft.longRunDay === d} onPress={() => setLongRunDay(d)} color={C.text} />
                    ))}
                </Row>
              </Section>
              <Section title="Strength sessions / week" right={<Badge text="Recommended: 2" />}>
                <P dim style={{ fontSize: 14, lineHeight: 20 }}>
                  Runner-specific strength (hips, glutes, calves, core) cuts injury risk. 25–40 min, bodyweight at first, gym later.
                </P>
                <Segmented
                  value={String(gym) as '0' | '1' | '2'}
                  onChange={(v) => setGym(Number(v) as 0 | 1 | 2)}
                  options={[
                    { value: '0', label: 'None' },
                    { value: '1', label: '1×' },
                    { value: '2', label: '2×' },
                  ]}
                />
              </Section>
            </>
          )}

          {step === 5 && <StartDate value={planStart} onChange={setPlanStart} draft={draft} current={existing?.planStart} />}

          {step === 6 && (
            <>
              <StepHeading eyebrow="Food" title="What do you like to eat?" sub="We’ll build your daily meal plans from these. You can always describe any other meal to the AI." />
              <Section title="Dietary requirements">
                <Row style={{ flexWrap: 'wrap' }} gap={8}>
                  {(
                    [
                      ['vegetarian', 'Vegetarian'],
                      ['vegan', 'Vegan'],
                      ['glutenFree', 'Gluten-free'],
                      ['dairyFree', 'Dairy-free'],
                    ] as [DietFlag, string][]
                  ).map(([k, l]) => (
                    <Chip key={k} label={l} selected={diet.includes(k)} onPress={() => toggleDiet(k)} />
                  ))}
                </Row>
              </Section>
              {(Object.keys(GROUP_LABEL) as FoodGroup[]).map((g) => {
                const foods = FOODS.filter((f) => f.group === g && compatible(f, diet));
                if (!foods.length) return null;
                return (
                  <View key={g} style={{ gap: 10 }}>
                    <Label>{GROUP_LABEL[g]}</Label>
                    <Row style={{ flexWrap: 'wrap' }} gap={8}>
                      {foods.map((f) => (
                        <Chip key={f.id} label={f.name} selected={liked.includes(f.id)} onPress={() => toggleFood(f.id)} />
                      ))}
                    </Row>
                  </View>
                );
              })}
              <View style={{ gap: 7 }}>
                <Text style={{ color: C.dim, fontSize: 13, fontWeight: '500' }}>Anything to avoid? (allergies, dislikes)</Text>
                <TextInput
                  value={dislikes}
                  onChangeText={setDislikes}
                  placeholder="e.g. no mushrooms, allergic to peanuts"
                  placeholderTextColor={C.faint}
                  selectionColor={C.accent}
                  multiline
                  style={{ backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.border, color: C.text, padding: 14, minHeight: 80, fontSize: 16, textAlignVertical: 'top' }}
                />
              </View>
              {liked.length < 6 && <P style={{ color: C.warn, fontSize: 14 }}>Pick at least 6 foods so we can build varied meals.</P>}
            </>
          )}

          {step === 7 && <Summary p={draft} />}
        </Animated.View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: C.bg, borderTopWidth: step === 0 ? 0 : 1, borderTopColor: C.border }}>
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          <Button title={ctaTitle} disabled={!valid && step !== 1} onPress={next} icon={step === 0 ? undefined : step === STEPS.length - 1 ? 'checkmark' : undefined} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepHeading({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <View style={{ gap: 8, marginBottom: 4 }}>
      <Text style={{ color: C.accent, fontSize: 13, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase' }}>{eyebrow}</Text>
      <H1>{title}</H1>
      {sub ? <P dim>{sub}</P> : null}
    </View>
  );
}

function Section({ title, right, children }: { title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 16 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: C.text, fontSize: 15, fontWeight: '600' }}>{title}</Text>
        {right}
      </Row>
      {children}
    </Card>
  );
}

function PrivacyNote() {
  return (
    <Row gap={10} style={{ paddingHorizontal: 4 }}>
      <Ionicons name="lock-closed-outline" size={16} color={C.faint} />
      <Text style={{ color: C.faint, fontSize: 13, flex: 1, lineHeight: 18 }}>Private by design — your details are stored only on this device.</Text>
    </Row>
  );
}

function Stepper({ icon, onPress, disabled, label }: { icon: 'add' | 'remove'; onPress: () => void; disabled?: boolean; label: string }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card2, borderWidth: 1, borderColor: C.border, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 })}
    >
      <Ionicons name={icon} size={20} color={C.text} />
    </Pressable>
  );
}

const longDate = (iso: string) => fromISO(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

function StartDate({ value, onChange, draft, current }: { value: string; onChange: (iso: string) => void; draft: Profile; current?: string }) {
  const today = todayISO();
  // Past days can't be picked; an existing plan keeps its start via the "Current start" chip.
  const min = today;
  const max = addDays(today, 120);
  // `draft.planStart` is this step's value, so the preview always matches the selection.
  const plan = useMemo(() => generatePlan(draft), [draft]);
  const race = raceDate(plan);
  const first = plan[0]?.sessions[0];
  const nextMon = addDays(today, (7 - weekday(today)) % 7 || 7);
  const quick: [string, string][] = [
    ['Today', today],
    ['Tomorrow', addDays(today, 1)],
    ['Next Monday', nextMon],
    ...(current && current !== today ? ([['Current start', current]] as [string, string][]) : []),
  ];

  return (
    <>
      <StepHeading eyebrow="Start date" title="When do you want to start?" sub="Pick any day. Your training days stay on the weekdays you chose — week 1 simply begins on this date." />
      <Row gap={8} style={{ flexWrap: 'wrap' }}>
        {quick.map(([label, iso]) => (
          <Chip key={label} label={label} selected={value === iso} onPress={() => onChange(iso)} />
        ))}
      </Row>
      <Card>
        <Calendar value={value} onChange={onChange} min={min} max={max} />
      </Card>
      <Card style={{ gap: 12 }}>
        <Row gap={12}>
          <IconBadge name="calendar-outline" />
          <View style={{ flex: 1, gap: 2 }}>
            <Label>Week 1 starts</Label>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }}>{longDate(value)}</Text>
            {first ? <Text style={{ color: C.dim, fontSize: 13 }}>First session: {first.title} · {prettyDate(first.date)}</Text> : null}
          </View>
        </Row>
        <Row gap={12}>
          <IconBadge name="flag-outline" />
          <View style={{ flex: 1, gap: 2 }}>
            <Label>Marathon day</Label>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: '600' }}>{race ? longDate(race) : '—'}</Text>
          </View>
        </Row>
        <P dim style={{ fontSize: 13, lineHeight: 19 }}>
          {plan.length} weeks of training. Missed a day later on? You can rearrange or cancel any session and the plan adapts.
        </P>
      </Card>
    </>
  );
}

function HealthConnectCard() {
  const { health } = useStore();
  const { available, connect, busy } = useConnectHealth();
  if (!available) return null;
  return (
    <Card style={{ gap: 12 }}>
      <Row gap={12}>
        <IconBadge name="heart" />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>Apple Health</Text>
          <Text style={{ color: C.dim, fontSize: 13, lineHeight: 18 }}>Sync your steps automatically and track weight, heart rate and sleep.</Text>
        </View>
      </Row>
      {health.connected ? <Badge text="Connected" icon="checkmark" /> : <Button small variant="secondary" title="Connect Apple Health" icon="heart" onPress={connect} loading={busy} />}
    </Card>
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
      <StepHeading eyebrow="Your plan" title={`${p.name}, here’s your plan.`} />
      <Card style={{ borderColor: C.accent, backgroundColor: '#0F1A13' }}>
        <Row gap={12}>
          <IconBadge name="flag-outline" />
          <View style={{ flex: 1, gap: 2 }}>
            <Label>Marathon day</Label>
            <Text style={{ color: C.text, fontSize: 26, fontWeight: '700', letterSpacing: -0.5 }}>{race ? prettyDate(race) : '—'}</Text>
          </View>
        </Row>
        <P dim style={{ fontSize: 14 }}>
          {plan.length} weeks · starts {prettyDate(p.planStart)}
          {p.planStart > todayISO() ? ` (in ${daysBetween(todayISO(), p.planStart)} days — walk your ${p.dailyStepGoal.toLocaleString()} steps until then!)` : ''}
        </P>
      </Card>
      <Card>
        <Label>Week 1</Label>
        <P>{plan[0]?.focus}</P>
        {firstRun && (
          <P dim style={{ fontSize: 14 }}>
            First session: {firstRun.title} · {firstRun.minutes} min
          </P>
        )}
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
            <Row key={l as string} style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <P dim style={{ fontSize: 14, flex: 1 }}>{l as string}</P>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: C.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{tt.kcal.toLocaleString()} kcal</Text>
                <Text style={{ color: C.faint, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                  P {tt.protein}g · C {tt.carbs}g · F {tt.fat}g
                </Text>
              </View>
            </Row>
          );
        })}
        <P dim style={{ fontSize: 13, lineHeight: 19 }}>
          Base metabolism {rest.bmr} kcal + daily living, plus {rest.steps.toLocaleString()} steps ({rest.stepsKcal} kcal), plus each day’s session. Carbs rise automatically on big days.
        </P>
      </Card>
      <HealthConnectCard />
      <ReminderSettings compact />
    </>
  );
}
