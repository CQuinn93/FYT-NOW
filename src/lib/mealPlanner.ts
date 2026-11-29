// Offline meal planner: builds a day of meals from the user's liked foods that lands
// close to the day's kcal + macro targets. Deterministic per (date, seed) so the plan
// is stable until the user hits "shuffle".

import { compatible, FOODS, type Food } from './foods';
import { roundMacros, sumMacros } from './nutrition';
import type { DailyTargets, Macros, Meal, MealItem, MealSlot, Profile } from './types';

export const SLOT_SPLIT: Record<MealSlot, number> = { breakfast: 0.25, lunch: 0.3, dinner: 0.32, snack: 0.13 };
export const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];
export const SLOT_LABEL: Record<MealSlot, string> = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snack: 'Snacks' };

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

function pick<T>(arr: T[], r: () => number): T | undefined {
  return arr.length ? arr[Math.floor(r() * arr.length)] : undefined;
}

const roundHalf = (x: number) => Math.max(0.5, Math.round(x * 2) / 2);

export function scaleFood(f: Food, servings: number): MealItem {
  const q = servings === 1 ? f.serving : `${servings} × ${f.serving}`;
  return roundMacros({
    name: f.name,
    quantity: q,
    kcal: f.kcal * servings,
    protein: f.protein * servings,
    carbs: f.carbs * servings,
    fat: f.fat * servings,
  });
}

export function makeMeal(name: string, items: MealItem[], source: Meal['source'], slot?: MealSlot, note?: string): Meal {
  return {
    id: `${source}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    name,
    slot,
    items,
    totals: roundMacros(sumMacros(items)),
    source,
    note,
  };
}

function pool(profile: Profile, slot: MealSlot): Food[] {
  const liked = new Set(profile.likedFoods);
  const ok = FOODS.filter((f) => compatible(f, profile.diet) && f.slots.includes(slot));
  const likedOk = ok.filter((f) => liked.has(f.id));
  // Fall back to everything compatible if the user liked very little in a group.
  return likedOk.length >= 2 ? likedOk : ok;
}

function byGroup(foods: Food[], ...groups: Food['group'][]) {
  return foods.filter((f) => groups.includes(f.group));
}

function buildSlot(profile: Profile, slot: MealSlot, target: Macros, r: () => number): Meal {
  const foods = pool(profile, slot);
  const items: MealItem[] = [];
  const add = (f: Food | undefined, servings: number, max = 3) => {
    if (!f) return;
    items.push(scaleFood(f, Math.min(max, roundHalf(servings))));
  };
  const remaining = () => {
    const t = sumMacros(items);
    return { kcal: target.kcal - t.kcal, protein: target.protein - t.protein, carbs: target.carbs - t.carbs, fat: target.fat - t.fat };
  };

  // 1) Protein anchor (~80% of slot protein)
  const protein = pick(byGroup(foods, 'protein', 'dairy'), r);
  if (protein) add(protein, (target.protein * 0.8) / Math.max(protein.protein, 1), slot === 'snack' ? 1.5 : 3);

  // 2) Veg / fruit for micronutrients
  if (slot === 'lunch' || slot === 'dinner') add(pick(byGroup(foods, 'veg'), r), 1, 2);
  else add(pick(byGroup(foods, 'fruit'), r), 1, 1.5);

  // 3) Carbs fill remaining carb target
  const carb = pick(byGroup(foods, 'carb'), r);
  if (carb && remaining().carbs > 10) add(carb, remaining().carbs / Math.max(carb.carbs, 1), 3);

  // 4) Fat top-up if still under on kcal
  const rem = remaining();
  if (rem.kcal > 80 && rem.fat > 4) {
    const fat = pick(byGroup(foods, 'fat'), r);
    if (fat) add(fat, Math.min(rem.kcal / fat.kcal, rem.fat / Math.max(fat.fat, 1)), 2);
  }

  const name = mealName(slot, items);
  return makeMeal(name, items, 'planner', slot);
}

function mealName(slot: MealSlot, items: MealItem[]): string {
  const main = items.slice(0, 2).map((i) => i.name.replace(/\s*\(.*\)/, '').toLowerCase());
  if (!main.length) return SLOT_LABEL[slot];
  const title = main.join(' & ');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

export function planDay(profile: Profile, targets: DailyTargets, seed: number): Record<MealSlot, Meal> {
  const r = rng(seed);
  const out = {} as Record<MealSlot, Meal>;
  for (const slot of SLOTS) {
    const k = SLOT_SPLIT[slot];
    out[slot] = buildSlot(profile, slot, {
      kcal: targets.kcal * k,
      protein: targets.protein * k,
      carbs: targets.carbs * k,
      fat: targets.fat * k,
    }, r);
  }
  return out;
}

/** Offline fallback parser: matches foods from the library and reads simple quantities. */
export function parseMealLocally(text: string): Meal | null {
  const lower = text.toLowerCase();
  const items: MealItem[] = [];
  const used = new Set<string>();
  // Longest aliases first so "brown rice" beats "rice".
  const candidates = FOODS.flatMap((f) => [f.name.toLowerCase(), ...(f.aliases ?? [])].map((a) => ({ a, f })))
    .sort((x, y) => y.a.length - x.a.length);
  let consumed = lower;
  for (const { a, f } of candidates) {
    if (used.has(f.id)) continue;
    const idx = consumed.indexOf(a);
    if (idx === -1) continue;
    used.add(f.id);
    // Only look at the words directly in front of the food ("150g chicken", "2 slices of toast").
    const before = consumed.slice(Math.max(0, idx - 16), idx);
    let servings = 1;
    const grams = before.match(/(\d+(?:\.\d+)?)\s*(g|grams?|ml)\s*(of\s*)?$/);
    const count = before.match(/(\d+(?:\.\d+)?)\s*(x|slices?|scoops?|cups?|tbsp|pieces?|large|medium)?\s*(of\s*)?$/);
    if (grams) servings = parseFloat(grams[1]) / f.grams;
    else if (count) servings = parseFloat(count[1]) / (f.id === 'eggs' || f.id === 'wholemeal_bread' || f.id === 'sourdough' ? 2 : 1);
    if (/\b(half|½)\b/.test(before)) servings = 0.5;
    servings = Math.max(0.25, Math.round(servings * 4) / 4);
    items.push({ ...scaleFood(f, servings), _pos: idx } as MealItem & { _pos: number });
    consumed = consumed.slice(0, idx) + ' '.repeat(a.length) + consumed.slice(idx + a.length);
  }
  if (!items.length) return null;
  items.sort((a, b) => (a as MealItem & { _pos: number })._pos - (b as MealItem & { _pos: number })._pos);
  items.forEach((i) => delete (i as Partial<MealItem & { _pos: number }>)._pos);
  const names = items.map((i, n) => { const x = i.name.replace(/\s*\(.*\)/, ''); return n ? x.toLowerCase() : x; });
  const name = names.length > 1 ? `${names.slice(0, -1).join(', ')} & ${names[names.length - 1].toLowerCase()}` : names[0];
  return makeMeal(name, items, 'local', undefined, 'Estimated offline from the built-in food library. Add an AI key in Profile for better accuracy.');
}
