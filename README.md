# FYT — Couch to Marathon (v0.1)

An Expo (SDK 58) app for iOS with a web companion from the same codebase. It takes you from
the couch to a marathon with a plan that adapts to you, runner-specific strength work, and
daily fuel targets that cover your body, 8,000 compulsory steps and that day's training.
Everything is stored on the device.

## Run it

```bash
npm install
npx expo start          # press i for the iOS simulator, or scan the QR with Expo Go on your iPhone
npx expo start --web    # web companion
npm run typecheck
npm run build:web       # static web build in dist/
```

Every native module used (AsyncStorage, SecureStore, SVG) ships in Expo Go, so you don't need a custom dev build.
For TestFlight: `npx eas-cli@latest build -p ios`.

## What's in v0.1

| Area | What it does |
|---|---|
| **Onboarding** (7 steps) | Name, sex, age, height and weight (metric or imperial), body goal, daily step minimum (≥ 8,000), current running ability, run days (3–5), long-run day, strength sessions (0–2), diet flags, liked foods, foods to avoid. Shows a summary with marathon date and fuel targets. |
| **Training plan** | 4 phases: Foundation (run/walk to 5K) → Build to 10K → Half → Marathon (with a 3-week taper). You join at the phase that matches your ability. Cut-back weeks, a milestone test at the end of each phase, tempo and interval sessions alternate, long runs grow about 10% a week. |
| **Strength** | Bodyweight in Foundation, then gym A/B templates (hips, glutes, calves, core). Scheduled on non-run days and never the day before the long run. Lighter in cut-back and taper weeks, none in race week. |
| **Guided timer** | Run/walk and interval sessions count down each segment and vibrate at every change. The timer is based on timestamps, so it keeps time if the app is backgrounded. |
| **Daily macros** | Mifflin–St Jeor BMR × 1.21 (daily living plus thermic effect of food) + calories from steps (the 8,000 minimum, or more if you log more) + kcal for that day's sessions ± goal adjustment. Protein is 1.6–2.0 g/kg, fat is 25% of calories (at least 0.8 g/kg), and carbs fill the rest, so they rise on big days. The deficit is halved on days with large sessions. |
| **Meal plan** | 4 meals a day built from your liked foods and scaled to that day's targets. The plan stays the same for a given day; you can shuffle it, mark meals eaten, or replace any meal. |
| **AI (Claude)** | Describe a meal in plain English and get an itemised breakdown with kcal, protein, carbs and fat. Use the result to replace a planned meal, log it as an extra, or save it as a custom meal. "AI plan my day" builds all 4 meals from your targets, training and preferences. |
| **Offline mode** | With no API key, a built-in food library (~60 foods) handles meal plans and simple text parsing such as "150g chicken with rice". |
| **Data** | AsyncStorage on the phone, localStorage on web. The API key goes in the iOS Keychain (SecureStore). Export and restore a JSON backup to move data between phone and web. |

## Structure

```
src/app/                 routes (expo-router)
  onboarding.tsx         7-step setup
  (tabs)/today.tsx       today's session, fuel ring, calorie breakdown, steps, meals
  (tabs)/train.tsx       whole journey, weekly km chart, phase filter
  (tabs)/fuel.tsx        day strip, meal slots, shuffle, AI plan, extras
  (tabs)/profile.tsx     profile, AI key, backup/restore, reset
  workout/[id].tsx       session detail + guided interval timer
  meal-builder.tsx       describe a meal / saved custom meals
src/lib/
  plan.ts                couch → marathon generator
  nutrition.ts           BMR, steps, session kcal, macro targets
  mealPlanner.ts         offline planner + offline text parser
  foods.ts               food library
  ai.ts                  Claude integration (structured JSON output)
  storage.ts, store.tsx  on-device persistence + app state
```

## Known limits / next steps

- **API key on device:** fine for personal use and testing. Before a public App Store release, send AI calls through a small backend proxy so no key ships to the client.
- Steps are entered by hand. Next: read them from HealthKit (`react-native-health`, needs a dev build).
- Paces are generic per phase. Next: set personal paces from the milestone test results.
- No notifications or reminders yet. Next: `expo-notifications`.
- Not medical advice.
