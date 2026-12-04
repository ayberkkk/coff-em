// Motor testleri için küçük, elle yazılmış katalog. src/content verisinden bağımsız.
import type { Drink, Entry, Equipment, Recipe, TasteVector } from '../content/types';

export function recipe(id: string, equipment: Equipment, totalMinutes: number): Recipe {
  return {
    id,
    name: id,
    equipment,
    summary: '',
    totalMinutes,
    difficulty: 1,
    coffeeGrams: 15,
    waterMl: 200,
    grind: 'medium',
    waterTempC: 93,
    ingredients: [],
    steps: [],
  };
}

const tv = (acidity: number, body: number, sweetness: number, bitterness: number): TasteVector => ({
  acidity,
  body,
  sweetness,
  bitterness,
});

export function drink(id: string, over: Partial<Drink> = {}): Drink {
  return {
    id,
    name: id,
    description: '',
    caffeineMg: 80,
    hasMilk: false,
    strength: 3,
    profile: tv(3, 3, 3, 3),
    moods: [],
    recipeIds: [],
    availableOutside: false,
    ...over,
  };
}

export const recipes: Recipe[] = [
  recipe('r-cezve', 'cezve', 5),
  recipe('r-espresso', 'espresso', 2),
  recipe('r-latte', 'espresso', 4),
  recipe('r-latte-moka', 'moka', 8),
  recipe('r-v60', 'v60', 5),
  recipe('r-fp', 'frenchpress', 8),
  recipe('r-instant', 'none', 2),
  recipe('r-decaf-latte', 'espresso', 4),
];

export const drinks: Drink[] = [
  drink('turk-kahvesi', {
    caffeineMg: 65,
    strength: 4,
    profile: tv(2, 5, 2, 4),
    moods: ['enjoy', 'wake'],
    recipeIds: ['r-cezve'],
    availableOutside: true,
    ritual: true,
  }),
  drink('espresso', {
    caffeineMg: 63,
    strength: 5,
    profile: tv(3, 4, 2, 4),
    moods: ['wake'],
    recipeIds: ['r-espresso'],
    availableOutside: true,
  }),
  drink('latte', {
    caffeineMg: 63,
    hasMilk: true,
    strength: 2,
    profile: tv(2, 3, 4, 2),
    moods: ['sweet', 'enjoy'],
    recipeIds: ['r-latte-moka', 'r-latte'],
    availableOutside: true,
  }),
  drink('v60', {
    caffeineMg: 120,
    strength: 3,
    profile: tv(4, 2, 3, 2),
    moods: ['enjoy', 'light'],
    recipeIds: ['r-v60'],
    ritual: true,
  }),
  drink('french-press', {
    caffeineMg: 110,
    strength: 4,
    profile: tv(2, 4, 3, 3),
    moods: ['wake', 'enjoy'],
    recipeIds: ['r-fp'],
  }),
  drink('hazir-kahve', {
    caffeineMg: 60,
    strength: 2,
    profile: tv(2, 2, 2, 3),
    moods: ['wake'],
    recipeIds: ['r-instant'],
  }),
  drink('decaf-latte', {
    caffeineMg: 5,
    hasMilk: true,
    strength: 1,
    profile: tv(2, 3, 4, 1),
    moods: ['light', 'sweet'],
    recipeIds: ['r-decaf-latte'],
    availableOutside: true,
  }),
];

let seq = 0;
export function entry(over: Partial<Entry> = {}): Entry {
  seq += 1;
  return {
    id: `e${seq}`,
    createdAt: new Date(2026, 0, 1, 9).getTime(),
    name: 'kahve',
    place: { kind: 'home' },
    rating: 3,
    tags: [],
    caffeineMg: 80,
    favorite: false,
    neverAgain: false,
    ...over,
  };
}

/** Yerel saatle sabit bir an */
export const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min);

export const MIDDAY = at(2026, 3, 10, 12);
export const MORNING = at(2026, 3, 10, 8);
export const EVENING = at(2026, 3, 10, 21);
