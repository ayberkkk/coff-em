import type { Suggestion } from '../../engine';
import type { Equipment } from '../../content/types';
import { EQUIPMENT_OPTIONS } from './labels';

/** Öneriyi "içtim" diye kaydetme linki (günlük özelliğinin sözleşmesi). */
export function logLink(s: Suggestion): string {
  const p = new URLSearchParams({ drink: s.drink.id });
  if (s.recipe) p.set('recipe', s.recipe.id);
  return `/gunluk/yeni?${p.toString()}`;
}

/** Demleme modu (tarif varsa). */
export const brewLink = (s: Suggestion) => (s.recipe ? `/rehber/tarif/${s.recipe.id}/demle` : undefined);

/** Kart tıklaması: tarif varsa tarife, yoksa kayda. */
export const primaryLink = (s: Suggestion) => (s.recipe ? `/rehber/tarif/${s.recipe.id}` : logLink(s));

/** "Espresso makinesi"; ekipmansız tarifte "Ekipmansız". */
export function equipmentLabel(eq: Equipment): string {
  if (eq === 'none') return 'Ekipmansız';
  return EQUIPMENT_OPTIONS.find((o) => o.value === eq)?.label ?? eq;
}

/** "6 dk" ya da "Kafeden" */
export const durationLabel = (s: Suggestion) => (s.recipe ? `${s.recipe.totalMinutes} dk` : 'Kafeden');
