// Mutfak (ekipman + malzeme) için saf yardımcılar.
import { hasAllFor, type PantryItem } from '../../content/pantry';
import type { Equipment, Recipe } from '../../content/types';

/** "Sonra" denildiyse bu oturumda bir daha sorma. */
export const KITCHEN_LATER_KEY = 'coffem.kitchenLater';

/** Ekipmanı ve tüm malzemeleri olan tarifler: önce kolay ve kısa olanlar. */
export function makeableRecipes(all: readonly Recipe[], equipment: readonly Equipment[], pantry: readonly PantryItem[] | null): Recipe[] {
  const owned = new Set(equipment);
  return all
    .filter((r) => (r.equipment === 'none' || owned.has(r.equipment)) && hasAllFor(r, pantry))
    .sort((a, b) => a.difficulty - b.difficulty || a.totalMinutes - b.totalMinutes || a.name.localeCompare(b.name, 'tr'));
}

/** İlk açılışta mutfak sorulsun mu? (yüklenirken hayır) */
export function shouldAskKitchen(pantry: PantryItem[] | null | undefined, laterFlag: string | null): boolean {
  return pantry === null && laterFlag == null;
}
