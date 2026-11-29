// AI nutrition assistant (Claude).
//
// - parseMeal: plain-English meal → itemised macros ("2 eggs on toast with half an avocado")
// - generateDayPlan: liked foods + today's targets → 4 meals that hit the numbers
//
// v0.1 note: the API key is entered by the user and stored on-device (Keychain via
// SecureStore on iOS). For a public release, route these calls through a small backend
// proxy instead of shipping keys to the client.

import Anthropic from '@anthropic-ai/sdk';
import { FOOD_BY_ID } from './foods';
import { makeMeal, SLOTS } from './mealPlanner';
import type { DailyTargets, Meal, MealItem, MealSlot, Profile } from './types';

const MODEL = 'claude-opus-5-5';

const ITEM_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Food name, e.g. "Scrambled eggs"' },
    quantity: { type: 'string', description: 'Amount with unit, e.g. "2 large (100 g)"' },
    kcal: { type: 'number' },
    protein: { type: 'number', description: 'grams' },
    carbs: { type: 'number', description: 'grams' },
    fat: { type: 'number', description: 'grams' },
  },
  required: ['name', 'quantity', 'kcal', 'protein', 'carbs', 'fat'],
  additionalProperties: false,
} as const;

const MEAL_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Short, appetising meal title' },
    items: { type: 'array', items: ITEM_SCHEMA },
    note: { type: 'string', description: 'One short sentence: assumptions made or a runner-specific tip' },
  },
  required: ['name', 'items', 'note'],
  additionalProperties: false,
} as const;

const DAY_SCHEMA = {
  type: 'object',
  properties: {
    breakfast: MEAL_SCHEMA,
    lunch: MEAL_SCHEMA,
    dinner: MEAL_SCHEMA,
    snack: MEAL_SCHEMA,
  },
  required: ['breakfast', 'lunch', 'dinner', 'snack'],
  additionalProperties: false,
} as const;

const SYSTEM = `You are the nutrition engine inside FYT, a couch-to-marathon running app.
You estimate calories and macronutrients (protein, carbohydrate, fat in grams) for foods described in plain English, using standard nutrition references (USDA FoodData Central, UK CoFID, typical supermarket labels).
Rules:
- Break meals into individual ingredients/items. Include cooking oils, sauces and spreads when they are mentioned or clearly implied.
- When a portion is vague, assume a typical adult portion and state the assumed amount in "quantity".
- Recognise brand names and restaurant items and use their published values when you know them.
- kcal should be consistent with 4/4/9 kcal per gram of protein/carbs/fat (±10%; alcohol and fibre explain differences).
- Round kcal to whole numbers and macros to one decimal place.`;

type RawMeal = { name: string; items: MealItem[]; note: string };

let cachedClient: { key: string; client: Anthropic } | null = null;
function client(apiKey: string) {
  if (cachedClient?.key !== apiKey) {
    cachedClient = {
      key: apiKey,
      // Required for React Native / web: the request is made from the device.
      client: new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 90_000 }),
    };
  }
  return cachedClient.client;
}

export class AIError extends Error {}

async function ask<T>(apiKey: string, prompt: string, schema: object, maxTokens = 4000): Promise<T> {
  try {
    const res = await client(apiKey).beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      system: SYSTEM,
      // Simple extraction: low effort keeps it fast and cheap on the user's key.
      output_config: { effort: 'low', format: { type: 'json_schema', schema: schema as Record<string, unknown> } },
      // If the primary model declines, the API re-runs the request on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      messages: [{ role: 'user', content: prompt }],
    });
    if (res.stop_reason === 'refusal') throw new AIError('The AI declined this request. Try rephrasing it.');
    if (res.stop_reason === 'max_tokens') throw new AIError('The response was cut off. Try a shorter description.');
    const text = res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    return JSON.parse(text) as T;
  } catch (e) {
    if (e instanceof AIError) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new AIError('Your API key was rejected. Check it in Profile → AI.');
    if (e instanceof Anthropic.RateLimitError) throw new AIError('Rate limited — wait a moment and try again.');
    if (e instanceof Anthropic.APIConnectionError) throw new AIError('No connection to the AI service. Check your internet.');
    if (e instanceof Anthropic.APIError) throw new AIError(`AI error (${e.status ?? '?'}): ${e.message}`);
    if (e instanceof SyntaxError) throw new AIError('Could not read the AI response. Please try again.');
    throw e;
  }
}

function toMeal(raw: RawMeal, source: Meal['source'], slot?: MealSlot): Meal {
  const items = raw.items.map((i) => ({
    ...i,
    kcal: Math.round(i.kcal),
    protein: Math.round(i.protein * 10) / 10,
    carbs: Math.round(i.carbs * 10) / 10,
    fat: Math.round(i.fat * 10) / 10,
  }));
  return makeMeal(raw.name, items, source, slot, raw.note);
}

/** Plain English → itemised meal with macros. */
export async function parseMeal(apiKey: string, description: string, asCustom = false): Promise<Meal> {
  const raw = await ask<RawMeal>(
    apiKey,
    `Work out the nutrition for this meal and itemise it:\n\n"""${description.trim()}"""`,
    MEAL_SCHEMA,
  );
  if (!raw.items.length) throw new AIError("Couldn't find any food in that description.");
  return toMeal(raw, asCustom ? 'custom' : 'ai');
}

/** Generates a full day of meals hitting the day's targets using the user's preferences. */
export async function generateDayPlan(
  apiKey: string,
  profile: Profile,
  targets: DailyTargets,
  dayContext: string,
): Promise<Record<MealSlot, Meal>> {
  const liked = profile.likedFoods.map((id) => FOOD_BY_ID[id]?.name).filter(Boolean).join(', ');
  const prompt = `Create one day of meals for a runner.

Daily targets: ${targets.kcal} kcal, ${targets.protein} g protein, ${targets.carbs} g carbs, ${targets.fat} g fat.
Split roughly: breakfast 25%, lunch 30%, dinner 32%, snacks 13%. The four meals together must land within ±5% of the kcal target and within ±10 g of protein.
Today's training: ${dayContext}
Diet requirements: ${profile.diet.length ? profile.diet.join(', ') : 'none'}.
Foods they like (build meals mainly from these): ${liked || 'no preference given'}.
Foods/notes to avoid: ${profile.dislikedText.trim() || 'none'}.
Keep meals realistic and quick to prepare (≤ 30 min). If they train today, make the meal before training easy to digest and include carbs + protein after.`;
  const raw = await ask<Record<MealSlot, RawMeal>>(apiKey, prompt, DAY_SCHEMA, 8000);
  const out = {} as Record<MealSlot, Meal>;
  for (const s of SLOTS) out[s] = toMeal(raw[s], 'ai', s);
  return out;
}
