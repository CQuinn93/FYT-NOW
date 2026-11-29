// Built-in food library (per typical serving). Used for onboarding preferences,
// the offline meal planner, and offline text parsing when no AI key is set.
// Values are typical averages (UK/US labels, USDA) — good enough for planning.

import type { DietFlag, MealSlot } from './types';

export type FoodGroup = 'protein' | 'carb' | 'veg' | 'fruit' | 'fat' | 'dairy';

export interface Food {
  id: string;
  name: string;
  group: FoodGroup;
  serving: string; // human-readable serving
  grams: number; // grams per serving (for scaling)
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  slots: MealSlot[];
  flags: DietFlag[]; // diets this food is compatible with
  aliases?: string[];
}

const V: DietFlag[] = ['vegetarian'];
const VG: DietFlag[] = ['vegetarian', 'vegan'];
const GF: DietFlag[] = ['glutenFree'];
const DF: DietFlag[] = ['dairyFree'];
const ALL: DietFlag[] = ['vegetarian', 'vegan', 'glutenFree', 'dairyFree'];
const MEAT: DietFlag[] = ['glutenFree', 'dairyFree'];
const B: MealSlot[] = ['breakfast'];
const LD: MealSlot[] = ['lunch', 'dinner'];
const S: MealSlot[] = ['snack'];
const BS: MealSlot[] = ['breakfast', 'snack'];
const ANY: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export const FOODS: Food[] = [
  // Proteins
  { id: 'chicken', name: 'Chicken breast', group: 'protein', serving: '150 g cooked', grams: 150, kcal: 248, protein: 46, carbs: 0, fat: 5, slots: LD, flags: MEAT, aliases: ['chicken'] },
  { id: 'turkey_mince', name: 'Lean turkey mince', group: 'protein', serving: '150 g cooked', grams: 150, kcal: 255, protein: 40, carbs: 0, fat: 10, slots: LD, flags: MEAT, aliases: ['turkey'] },
  { id: 'beef_mince', name: 'Lean beef mince (5%)', group: 'protein', serving: '150 g cooked', grams: 150, kcal: 290, protein: 39, carbs: 0, fat: 14, slots: LD, flags: MEAT, aliases: ['beef', 'mince', 'steak'] },
  { id: 'salmon', name: 'Salmon fillet', group: 'protein', serving: '140 g', grams: 140, kcal: 290, protein: 31, carbs: 0, fat: 18, slots: LD, flags: MEAT, aliases: ['salmon'] },
  { id: 'tuna', name: 'Tuna (tinned in water)', group: 'protein', serving: '1 tin (112 g)', grams: 112, kcal: 125, protein: 28, carbs: 0, fat: 1, slots: LD, flags: MEAT, aliases: ['tuna'] },
  { id: 'cod', name: 'White fish (cod)', group: 'protein', serving: '150 g', grams: 150, kcal: 158, protein: 35, carbs: 0, fat: 1.5, slots: LD, flags: MEAT, aliases: ['cod', 'white fish', 'haddock'] },
  { id: 'prawns', name: 'Prawns', group: 'protein', serving: '150 g', grams: 150, kcal: 150, protein: 34, carbs: 0, fat: 1.5, slots: LD, flags: MEAT, aliases: ['prawns', 'shrimp'] },
  { id: 'eggs', name: 'Eggs', group: 'protein', serving: '2 large', grams: 100, kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, slots: ['breakfast', 'lunch'], flags: [...V, ...GF, ...DF], aliases: ['egg', 'eggs', 'omelette', 'scrambled'] },
  { id: 'tofu', name: 'Firm tofu', group: 'protein', serving: '150 g', grams: 150, kcal: 216, protein: 24, carbs: 3, fat: 12, slots: LD, flags: ALL, aliases: ['tofu'] },
  { id: 'tempeh', name: 'Tempeh', group: 'protein', serving: '100 g', grams: 100, kcal: 192, protein: 20, carbs: 8, fat: 11, slots: LD, flags: ALL, aliases: ['tempeh'] },
  { id: 'lentils', name: 'Lentils (cooked)', group: 'protein', serving: '200 g', grams: 200, kcal: 230, protein: 18, carbs: 40, fat: 0.8, slots: LD, flags: ALL, aliases: ['lentil', 'dal', 'dhal'] },
  { id: 'chickpeas', name: 'Chickpeas', group: 'protein', serving: '200 g', grams: 200, kcal: 328, protein: 18, carbs: 54, fat: 5, slots: LD, flags: ALL, aliases: ['chickpea', 'hummus'] },
  { id: 'black_beans', name: 'Black beans', group: 'protein', serving: '200 g', grams: 200, kcal: 264, protein: 18, carbs: 47, fat: 1, slots: LD, flags: ALL, aliases: ['beans', 'black bean'] },
  { id: 'whey', name: 'Whey protein shake', group: 'protein', serving: '1 scoop (30 g)', grams: 30, kcal: 120, protein: 24, carbs: 3, fat: 1.5, slots: S, flags: [...V, ...GF], aliases: ['protein shake', 'whey', 'shake'] },
  { id: 'pea_protein', name: 'Plant protein shake', group: 'protein', serving: '1 scoop (30 g)', grams: 30, kcal: 115, protein: 22, carbs: 2, fat: 2, slots: S, flags: ALL, aliases: ['vegan protein', 'pea protein'] },
  { id: 'ham', name: 'Lean ham', group: 'protein', serving: '4 slices (60 g)', grams: 60, kcal: 66, protein: 11, carbs: 1, fat: 2, slots: ['lunch'], flags: MEAT, aliases: ['ham'] },
  { id: 'pork', name: 'Pork loin', group: 'protein', serving: '150 g cooked', grams: 150, kcal: 290, protein: 41, carbs: 0, fat: 13, slots: LD, flags: MEAT, aliases: ['pork'] },

  // Dairy / alternatives
  { id: 'greek_yogurt', name: 'Greek yogurt (0%)', group: 'dairy', serving: '200 g', grams: 200, kcal: 118, protein: 20, carbs: 7.2, fat: 0.8, slots: BS, flags: [...V, ...GF], aliases: ['greek yogurt', 'yogurt', 'yoghurt'] },
  { id: 'skyr', name: 'Skyr', group: 'dairy', serving: '150 g', grams: 150, kcal: 95, protein: 16, carbs: 6, fat: 0.3, slots: BS, flags: [...V, ...GF], aliases: ['skyr'] },
  { id: 'cottage', name: 'Cottage cheese', group: 'dairy', serving: '150 g', grams: 150, kcal: 147, protein: 17, carbs: 5, fat: 6.5, slots: BS, flags: [...V, ...GF], aliases: ['cottage cheese'] },
  { id: 'milk', name: 'Semi-skimmed milk', group: 'dairy', serving: '250 ml', grams: 250, kcal: 123, protein: 8.5, carbs: 12, fat: 4.5, slots: B, flags: [...V, ...GF], aliases: ['milk'] },
  { id: 'soy_milk', name: 'Soya milk', group: 'dairy', serving: '250 ml', grams: 250, kcal: 98, protein: 8, carbs: 6, fat: 4.5, slots: B, flags: ALL, aliases: ['soy milk', 'soya milk', 'oat milk'] },
  { id: 'cheddar', name: 'Cheddar', group: 'dairy', serving: '30 g', grams: 30, kcal: 124, protein: 7.6, carbs: 0, fat: 10, slots: ['lunch', 'snack'], flags: [...V, ...GF], aliases: ['cheese', 'cheddar'] },
  { id: 'feta', name: 'Feta', group: 'dairy', serving: '40 g', grams: 40, kcal: 106, protein: 5.7, carbs: 0.6, fat: 8.5, slots: LD, flags: [...V, ...GF], aliases: ['feta'] },

  // Carbs
  { id: 'oats', name: 'Rolled oats', group: 'carb', serving: '50 g dry', grams: 50, kcal: 190, protein: 6.5, carbs: 32, fat: 3.5, slots: B, flags: [...VG, ...DF], aliases: ['oats', 'porridge', 'oatmeal', 'overnight oats'] },
  { id: 'granola', name: 'Granola', group: 'carb', serving: '45 g', grams: 45, kcal: 200, protein: 4.5, carbs: 29, fat: 7, slots: B, flags: [...VG, ...DF], aliases: ['granola', 'muesli'] },
  { id: 'wholemeal_bread', name: 'Wholemeal bread', group: 'carb', serving: '2 slices', grams: 80, kcal: 190, protein: 8, carbs: 32, fat: 2.5, slots: ['breakfast', 'lunch'], flags: [...VG, ...DF], aliases: ['toast', 'bread', 'sandwich'] },
  { id: 'sourdough', name: 'Sourdough', group: 'carb', serving: '2 slices', grams: 100, kcal: 240, protein: 9, carbs: 47, fat: 1.5, slots: ['breakfast', 'lunch'], flags: [...VG, ...DF], aliases: ['sourdough'] },
  { id: 'bagel', name: 'Bagel', group: 'carb', serving: '1 bagel', grams: 85, kcal: 230, protein: 9, carbs: 45, fat: 1.4, slots: B, flags: [...VG, ...DF], aliases: ['bagel'] },
  { id: 'wrap', name: 'Tortilla wrap', group: 'carb', serving: '1 large wrap', grams: 64, kcal: 190, protein: 5.5, carbs: 32, fat: 4.5, slots: ['lunch'], flags: [...VG, ...DF], aliases: ['wrap', 'tortilla', 'burrito'] },
  { id: 'rice', name: 'Rice (cooked)', group: 'carb', serving: '180 g', grams: 180, kcal: 234, protein: 4.9, carbs: 51, fat: 0.5, slots: LD, flags: ALL, aliases: ['rice'] },
  { id: 'brown_rice', name: 'Brown rice (cooked)', group: 'carb', serving: '180 g', grams: 180, kcal: 220, protein: 4.7, carbs: 46, fat: 1.6, slots: LD, flags: ALL, aliases: ['brown rice'] },
  { id: 'pasta', name: 'Pasta (cooked)', group: 'carb', serving: '200 g', grams: 200, kcal: 314, protein: 11.5, carbs: 61, fat: 1.8, slots: LD, flags: [...VG, ...DF], aliases: ['pasta', 'spaghetti', 'penne', 'noodles'] },
  { id: 'potato', name: 'Potatoes', group: 'carb', serving: '250 g', grams: 250, kcal: 215, protein: 5, carbs: 48, fat: 0.3, slots: LD, flags: ALL, aliases: ['potato', 'potatoes', 'mash'] },
  { id: 'sweet_potato', name: 'Sweet potato', group: 'carb', serving: '200 g', grams: 200, kcal: 172, protein: 3.2, carbs: 40, fat: 0.2, slots: LD, flags: ALL, aliases: ['sweet potato'] },
  { id: 'quinoa', name: 'Quinoa (cooked)', group: 'carb', serving: '180 g', grams: 180, kcal: 216, protein: 8, carbs: 38, fat: 3.5, slots: LD, flags: ALL, aliases: ['quinoa'] },
  { id: 'couscous', name: 'Couscous (cooked)', group: 'carb', serving: '180 g', grams: 180, kcal: 202, protein: 6.8, carbs: 42, fat: 0.3, slots: LD, flags: [...VG, ...DF], aliases: ['couscous'] },
  { id: 'rice_cakes', name: 'Rice cakes', group: 'carb', serving: '3 cakes', grams: 27, kcal: 105, protein: 2.1, carbs: 22, fat: 0.8, slots: S, flags: ALL, aliases: ['rice cake', 'rice cakes'] },

  // Fruit
  { id: 'banana', name: 'Banana', group: 'fruit', serving: '1 medium', grams: 118, kcal: 105, protein: 1.3, carbs: 27, fat: 0.4, slots: BS, flags: ALL, aliases: ['banana'] },
  { id: 'berries', name: 'Mixed berries', group: 'fruit', serving: '150 g', grams: 150, kcal: 70, protein: 1, carbs: 16, fat: 0.5, slots: BS, flags: ALL, aliases: ['berries', 'blueberries', 'strawberries', 'raspberries'] },
  { id: 'apple', name: 'Apple', group: 'fruit', serving: '1 medium', grams: 180, kcal: 95, protein: 0.5, carbs: 25, fat: 0.3, slots: S, flags: ALL, aliases: ['apple'] },
  { id: 'orange', name: 'Orange', group: 'fruit', serving: '1 medium', grams: 150, kcal: 70, protein: 1.3, carbs: 17, fat: 0.2, slots: S, flags: ALL, aliases: ['orange'] },
  { id: 'dates', name: 'Medjool dates', group: 'fruit', serving: '2 dates', grams: 48, kcal: 133, protein: 0.9, carbs: 36, fat: 0.1, slots: S, flags: ALL, aliases: ['dates'] },
  { id: 'mango', name: 'Mango', group: 'fruit', serving: '150 g', grams: 150, kcal: 90, protein: 1.2, carbs: 22, fat: 0.6, slots: BS, flags: ALL, aliases: ['mango'] },

  // Veg
  { id: 'broccoli', name: 'Broccoli', group: 'veg', serving: '100 g', grams: 100, kcal: 35, protein: 2.4, carbs: 7, fat: 0.4, slots: LD, flags: ALL, aliases: ['broccoli'] },
  { id: 'spinach', name: 'Spinach', group: 'veg', serving: '80 g', grams: 80, kcal: 18, protein: 2.3, carbs: 2.9, fat: 0.3, slots: ['breakfast', 'lunch', 'dinner'], flags: ALL, aliases: ['spinach'] },
  { id: 'salad', name: 'Mixed salad', group: 'veg', serving: '1 bowl (100 g)', grams: 100, kcal: 20, protein: 1.3, carbs: 3.5, fat: 0.2, slots: LD, flags: ALL, aliases: ['salad', 'lettuce', 'leaves'] },
  { id: 'peppers', name: 'Peppers', group: 'veg', serving: '1 pepper', grams: 120, kcal: 31, protein: 1.2, carbs: 7, fat: 0.4, slots: LD, flags: ALL, aliases: ['pepper', 'peppers'] },
  { id: 'green_beans', name: 'Green beans', group: 'veg', serving: '100 g', grams: 100, kcal: 31, protein: 1.8, carbs: 7, fat: 0.1, slots: LD, flags: ALL, aliases: ['green beans'] },
  { id: 'stir_fry_veg', name: 'Stir-fry vegetables', group: 'veg', serving: '150 g', grams: 150, kcal: 60, protein: 3, carbs: 10, fat: 0.5, slots: LD, flags: ALL, aliases: ['stir fry', 'stir-fry', 'vegetables', 'veg'] },
  { id: 'tomatoes', name: 'Tomatoes', group: 'veg', serving: '2 medium', grams: 240, kcal: 43, protein: 2.1, carbs: 9, fat: 0.5, slots: ['breakfast', 'lunch', 'dinner'], flags: ALL, aliases: ['tomato', 'tomatoes'] },
  { id: 'mushrooms', name: 'Mushrooms', group: 'veg', serving: '100 g', grams: 100, kcal: 22, protein: 3.1, carbs: 3.3, fat: 0.3, slots: ['breakfast', 'lunch', 'dinner'], flags: ALL, aliases: ['mushroom', 'mushrooms'] },
  { id: 'carrots', name: 'Carrots', group: 'veg', serving: '100 g', grams: 100, kcal: 41, protein: 0.9, carbs: 10, fat: 0.2, slots: LD, flags: ALL, aliases: ['carrot', 'carrots'] },

  // Fats
  { id: 'avocado', name: 'Avocado', group: 'fat', serving: '½ avocado', grams: 75, kcal: 120, protein: 1.5, carbs: 6.4, fat: 11, slots: ANY, flags: ALL, aliases: ['avocado', 'guacamole'] },
  { id: 'peanut_butter', name: 'Peanut butter', group: 'fat', serving: '1 tbsp (16 g)', grams: 16, kcal: 95, protein: 3.6, carbs: 3.2, fat: 8, slots: BS, flags: ALL, aliases: ['peanut butter', 'pb'] },
  { id: 'almonds', name: 'Almonds', group: 'fat', serving: '30 g', grams: 30, kcal: 174, protein: 6.3, carbs: 6.5, fat: 15, slots: S, flags: ALL, aliases: ['almonds', 'nuts'] },
  { id: 'olive_oil', name: 'Olive oil', group: 'fat', serving: '1 tbsp', grams: 14, kcal: 119, protein: 0, carbs: 0, fat: 13.5, slots: LD, flags: ALL, aliases: ['olive oil', 'oil'] },
  { id: 'chia', name: 'Chia seeds', group: 'fat', serving: '1 tbsp (12 g)', grams: 12, kcal: 58, protein: 2, carbs: 5, fat: 3.7, slots: B, flags: ALL, aliases: ['chia'] },
  { id: 'dark_choc', name: 'Dark chocolate (70%)', group: 'fat', serving: '20 g', grams: 20, kcal: 120, protein: 1.6, carbs: 9, fat: 8.5, slots: S, flags: [...VG, ...GF, ...DF], aliases: ['chocolate'] },
];

export const FOOD_BY_ID = Object.fromEntries(FOODS.map((f) => [f.id, f])) as Record<string, Food>;

export const GROUP_LABEL: Record<FoodGroup, string> = {
  protein: 'Proteins',
  carb: 'Carbs',
  veg: 'Vegetables',
  fruit: 'Fruit',
  fat: 'Healthy fats',
  dairy: 'Dairy & alternatives',
};

export function compatible(food: Food, diet: DietFlag[]): boolean {
  return diet.every((d) => food.flags.includes(d));
}
