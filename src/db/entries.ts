// Günlük kayıtları için tek giriş noktası. UI doğrudan db.entries'e yazmaz;
// her yazma updatedAt + dirty işaretler ki senkron motoru göndersin.
import type { Entry } from '../content/types';
import { db, type CoffemDB, type LocalEntry } from './db';

export type NewEntry = Omit<Entry, 'id' | 'createdAt'> & Partial<Pick<Entry, 'id' | 'createdAt'>>;

let onLocalChange: (() => void) | undefined;
/** Senkron motoru buraya abone olur (yazmadan sonra kısa gecikmeyle senkron). */
export function setLocalChangeListener(fn: (() => void) | undefined) {
  onLocalChange = fn;
}

/** Diğer depolar (beans, ayarlar) da aynı senkron tetikleyicisini kullanır. */
export function notifyLocalChange() {
  onLocalChange?.();
}

function strip(e: LocalEntry): Entry {
  const { updatedAt: _u, deletedAt: _d, dirty: _x, ...rest } = e;
  return rest;
}

export async function addEntry(input: NewEntry, d: CoffemDB = db): Promise<Entry> {
  const now = Date.now();
  const rec: LocalEntry = {
    ...input,
    id: input.id ?? crypto.randomUUID(),
    createdAt: input.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
    dirty: 1,
  };
  await d.entries.add(rec);
  onLocalChange?.();
  return strip(rec);
}

export async function updateEntry(id: string, patch: Partial<Omit<Entry, 'id'>>, d: CoffemDB = db) {
  const n = await d.entries.update(id, { ...patch, updatedAt: Date.now(), dirty: 1 });
  if (n) onLocalChange?.();
  return n > 0;
}

/** Yumuşak silme: kayıt senkronlanana kadar mezar taşı olarak kalır. */
export async function deleteEntry(id: string, d: CoffemDB = db) {
  const now = Date.now();
  const n = await d.entries.update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
  if (n) onLocalChange?.();
  return n > 0;
}

/** Silinmemiş kayıtlar, yeniden eskiye. */
export async function listEntries(d: CoffemDB = db): Promise<Entry[]> {
  const all = await d.entries.orderBy('createdAt').reverse().toArray();
  return all.filter((e) => !e.deletedAt).map(strip);
}

export async function getEntry(id: string, d: CoffemDB = db): Promise<Entry | undefined> {
  const e = await d.entries.get(id);
  return e && !e.deletedAt ? strip(e) : undefined;
}
