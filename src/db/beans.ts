// Kahvelerim için tek giriş noktası (entries.ts ile aynı kurallar): her yazma updatedAt +
// dirty işaretler ki senkron motoru göndersin; silme yumuşaktır.
import type { Bean } from '../content/types';
import { db, type CoffemDB, type LocalBean } from './db';
import { notifyLocalChange } from './entries';

export type NewBean = Omit<Bean, 'id' | 'createdAt'> & Partial<Pick<Bean, 'id' | 'createdAt'>>;

export function stripBean(b: LocalBean): Bean {
  const { updatedAt: _u, deletedAt: _d, dirty: _x, ...rest } = b;
  return rest;
}

export async function addBean(input: NewBean, d: CoffemDB = db): Promise<Bean> {
  const now = Date.now();
  const rec: LocalBean = {
    ...input,
    id: input.id ?? crypto.randomUUID(),
    createdAt: input.createdAt ?? now,
    updatedAt: now,
    deletedAt: null,
    dirty: 1,
  };
  await d.beans.add(rec);
  notifyLocalChange();
  return stripBean(rec);
}

export async function updateBean(id: string, patch: Partial<Omit<Bean, 'id'>>, d: CoffemDB = db) {
  const n = await d.beans.update(id, { ...patch, updatedAt: Date.now(), dirty: 1 });
  if (n) notifyLocalChange();
  return n > 0;
}

/** Yumuşak silme: senkronlanana kadar mezar taşı olarak kalır. */
export async function deleteBean(id: string, d: CoffemDB = db) {
  const now = Date.now();
  const n = await d.beans.update(id, { deletedAt: now, updatedAt: now, dirty: 1 });
  if (n) notifyLocalChange();
  return n > 0;
}

/** Silinmemiş kahveler, yeniden eskiye. */
export async function listBeans(d: CoffemDB = db): Promise<Bean[]> {
  const all = await d.beans.orderBy('createdAt').reverse().toArray();
  return all.filter((b) => !b.deletedAt).map(stripBean);
}

export async function getBean(id: string, d: CoffemDB = db): Promise<Bean | undefined> {
  const b = await d.beans.get(id);
  return b && !b.deletedAt ? stripBean(b) : undefined;
}
