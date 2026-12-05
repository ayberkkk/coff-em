import type { PantryItem } from '../content/pantry';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting, setSetting, type Settings } from '../db/db';
import { stripBean } from '../db/beans';
import { notifyLocalChange } from '../db/entries';
import type { Bean } from '../content/types';

/** Silinmemiş kahvelerim (yeniden eskiye). undefined = yükleniyor. */
export function useBeans(): Bean[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.beans.orderBy('createdAt').reverse().toArray();
    return all.filter((b) => !b.deletedAt).map(stripBean);
  });
}

/** undefined = yükleniyor, null = yok/silinmiş. */
export function useBean(id: string | undefined): Bean | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const b = await db.beans.get(id);
    return b && !b.deletedAt ? stripBean(b) : null;
  }, [id]);
}

export type OwnedEquipment = Settings['equipment'][number];

/** Ekipmanlarım (senkronlanan ayar). undefined = yükleniyor. */
export function useEquipment(): OwnedEquipment[] | undefined {
  return useLiveQuery(() => getSetting('equipment'), []);
}

export async function saveEquipment(list: OwnedEquipment[]) {
  await setSetting('equipment', list);
  notifyLocalChange();
}

/** Mutfağındakiler; null = henüz sorulmadı, undefined = yükleniyor. */
export function usePantry(): PantryItem[] | null | undefined {
  return useLiveQuery(() => getSetting('pantry'), []);
}

export async function savePantry(list: PantryItem[]) {
  await setSetting('pantry', list);
  notifyLocalChange();
}
