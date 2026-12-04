import { useLiveQuery } from 'dexie-react-hooks';
import { db, getSetting } from '../db/db';
import type { Entry } from '../content/types';

/** Silinmemiş tüm kayıtlar (yeniden eskiye). Dexie değişince otomatik yenilenir. undefined = yükleniyor. */
export function useEntries(): Entry[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.entries.orderBy('createdAt').reverse().toArray();
    return all.filter((e) => !e.deletedAt).map(({ updatedAt: _u, deletedAt: _d, dirty: _x, ...e }) => e);
  });
}

export function useEntry(id: string | undefined): Entry | null | undefined {
  return useLiveQuery(async () => {
    if (!id) return null;
    const e = await db.entries.get(id);
    if (!e || e.deletedAt) return null;
    const { updatedAt: _u, deletedAt: _d, dirty: _x, ...rest } = e;
    return rest;
  }, [id]);
}

export function useCaffeineLimit(): number {
  return useLiveQuery(() => getSetting('caffeineLimitMg'), [], 400);
}
