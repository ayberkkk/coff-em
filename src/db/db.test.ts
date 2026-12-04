import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { CoffemDB, getSetting, setSetting } from './db';
import { addEntry, deleteEntry, getEntry, listEntries, updateEntry } from './entries';

let d: CoffemDB;
beforeEach(async () => {
  d = new CoffemDB('coffem-test-' + Math.random());
  await d.open();
});

const base = { name: 'Sabah V60', place: { kind: 'home' as const }, rating: 4 as const, tags: [], caffeineMg: 150, favorite: false, neverAgain: false };

describe('entries repository', () => {
  it('ekler, listeler (yeniden eskiye) ve kirli işaretler', async () => {
    await addEntry({ ...base, createdAt: 1 }, d);
    await addEntry({ ...base, name: 'Latte', createdAt: 2 }, d);
    const list = await listEntries(d);
    expect(list.map((e) => e.name)).toEqual(['Latte', 'Sabah V60']);
    expect(await d.entries.where('dirty').equals(1).count()).toBe(2);
    expect(list[0]).not.toHaveProperty('dirty');
  });

  it('güncelleme updatedAt ilerletir, silme yumuşaktır', async () => {
    const e = await addEntry(base, d);
    await d.entries.update(e.id, { dirty: 0, updatedAt: 1 });
    await updateEntry(e.id, { rating: 5 }, d);
    const raw = await d.entries.get(e.id);
    expect(raw!.rating).toBe(5);
    expect(raw!.dirty).toBe(1);
    expect(raw!.updatedAt).toBeGreaterThan(1);

    await deleteEntry(e.id, d);
    expect(await getEntry(e.id, d)).toBeUndefined();
    expect(await listEntries(d)).toHaveLength(0);
    expect((await d.entries.get(e.id))!.deletedAt).toBeTruthy(); // mezar taşı senkron için duruyor
  });
});

describe('settings', () => {
  it('varsayılana düşer, güncellenince kirli olur', async () => {
    expect(await getSetting('caffeineLimitMg', d)).toBe(400);
    await setSetting('caffeineLimitMg', 300, d);
    expect(await getSetting('caffeineLimitMg', d)).toBe(300);
    expect((await d.settings.get('caffeineLimitMg'))!.dirty).toBe(1);
  });
});
