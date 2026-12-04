import type { Drink, Recipe } from './types';
import { recipes } from './recipes';
import { drinks } from './drinks';

export * from './types';
export { recipes } from './recipes';
export { drinks } from './drinks';
export { glossary } from './glossary';
export { regions } from './regions';

const drinkById = new Map(drinks.map((d) => [d.id, d]));
const recipeById = new Map(recipes.map((r) => [r.id, r]));

export function getDrink(id: string): Drink | undefined {
  return drinkById.get(id);
}

export function getRecipe(id: string): Recipe | undefined {
  return recipeById.get(id);
}

/** İçeceği yapan tarifler (drink.recipeIds sırasıyla) */
export function recipesForDrink(drinkId: string): Recipe[] {
  const drink = drinkById.get(drinkId);
  if (!drink) return [];
  return drink.recipeIds
    .map((id) => recipeById.get(id))
    .filter((r): r is Recipe => r !== undefined);
}

/** Bu tarifle yapılabilen içecekler */
export function drinksForRecipe(recipeId: string): Drink[] {
  return drinks.filter((d) => d.recipeIds.includes(recipeId));
}
