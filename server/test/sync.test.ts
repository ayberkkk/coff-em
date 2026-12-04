import { afterAll, describe, expect, it } from 'vitest';
import { entry, makeApp } from './helpers';
import { testSql } from './env';

const sql = testSql();
const t = makeApp(sql);
afterAll(() => sql.end());

describe('sync', () => {
  it('register → push → pull with cursor', async () => {
    const { deviceKey } = await t.register();
    const e1 = entry({ place: { kind: 'cafe', name: 'Kronotrop' }, photoId: crypto.randomUUID() });
    const e2 = entry({ taste: undefined, note: undefined, drinkId: undefined });

    const first = await t.sync(deviceKey, { since: 0, entries: [e1, e2], settings: [{ key: 'caffeineLimitMg', value: 300, updatedAt: 10 }] });
    expect(first.entries).toHaveLength(2);
    expect(first.entries.find((e) => e.id === e1.id)).toEqual({ ...e1, deletedAt: null });
    expect(first.entries.find((e) => e.id === e2.id)).toEqual({ ...e2, deletedAt: null, taste: undefined, note: undefined, drinkId: undefined });
    expect(first.settings).toEqual([{ key: 'caffeineLimitMg', value: 300, updatedAt: 10 }]);
    expect(first.cursor).toBeGreaterThan(0);

    // Hiçbir şey değişmediyse cursor'dan sonrası boş
    const again = await t.sync(deviceKey, { since: first.cursor });
    expect(again).toEqual({ entries: [], settings: [], beans: [], cursor: first.cursor });

    // İkinci cihaz gibi: sadece yeni değişiklik gelir
    const e1b = { ...e1, rating: 5 as const, updatedAt: e1.updatedAt + 1000 };
    const pushed = await t.sync(deviceKey, { since: first.cursor, entries: [e1b] });
    expect(pushed.entries.map((e) => e.rating)).toEqual([5]);
    expect(pushed.cursor).toBeGreaterThan(first.cursor);

    const fresh = await t.sync(deviceKey, { since: 0 });
    expect(fresh.entries).toHaveLength(2);
    expect(fresh.cursor).toBe(pushed.cursor);
  });

  it('last-write-wins: older update is ignored and the winner is echoed back', async () => {
    const { deviceKey } = await t.register();
    const e = entry({ updatedAt: 2000, name: 'yeni' });
    const r1 = await t.sync(deviceKey, { entries: [e] });

    const stale = { ...e, updatedAt: 1000, name: 'eski' };
    const r2 = await t.sync(deviceKey, { since: r1.cursor, entries: [stale] });
    expect(r2.entries).toHaveLength(1);
    expect(r2.entries[0].name).toBe('yeni');
    expect(r2.cursor).toBe(r1.cursor); // hiçbir şey yazılmadı

    const equal = { ...e, name: 'aynı an' };
    const r3 = await t.sync(deviceKey, { since: r1.cursor, entries: [equal] });
    expect(r3.entries[0].name).toBe('yeni');

    // Ayarlarda da LWW
    await t.sync(deviceKey, { settings: [{ key: 'k', value: { a: 2 }, updatedAt: 20 }] });
    const s = await t.sync(deviceKey, { settings: [{ key: 'k', value: { a: 1 }, updatedAt: 10 }] });
    expect(s.settings).toEqual([{ key: 'k', value: { a: 2 }, updatedAt: 20 }]);
  });

  it('duplicate ids in one batch keep the newest', async () => {
    const { deviceKey } = await t.register();
    const e = entry({ updatedAt: 100 });
    const r = await t.sync(deviceKey, { entries: [{ ...e, updatedAt: 300, name: 'son' }, e] });
    expect(r.entries).toHaveLength(1);
    expect(r.entries[0].name).toBe('son');
  });

  it('soft delete propagates to other devices', async () => {
    const { deviceKey } = await t.register();
    const e = entry({ updatedAt: 1000 });
    const r1 = await t.sync(deviceKey, { entries: [e] });

    const r2 = await t.sync(deviceKey, { since: r1.cursor, entries: [{ ...e, updatedAt: 2000, deletedAt: 2000 }] });
    expect(r2.entries[0].deletedAt).toBe(2000);

    // Eski cursor'la çeken başka cihaz silmeyi görür
    const other = await t.sync(deviceKey, { since: r1.cursor });
    expect(other.entries).toHaveLength(1);
    expect(other.entries[0]).toMatchObject({ id: e.id, deletedAt: 2000 });

    // Silmeden önceki eski bir düzenleme silmeyi geri almaz
    const r3 = await t.sync(deviceKey, { since: r2.cursor, entries: [{ ...e, updatedAt: 1500, name: 'x' }] });
    expect(r3.entries[0].deletedAt).toBe(2000);
  });

  it("another user's entry id cannot be overwritten or read", async () => {
    const a = await t.register();
    const b = await t.register();
    const e = entry({ updatedAt: 1000, name: 'A’nın' });
    await t.sync(a.deviceKey, { entries: [e] });

    const hijack = { ...e, updatedAt: 9_999_999_999_999, name: 'B ele geçirdi' };
    const rb = await t.sync(b.deviceKey, { entries: [hijack] });
    expect(rb.entries).toEqual([]);

    const ra = await t.sync(a.deviceKey, { since: 0 });
    expect(ra.entries).toHaveLength(1);
    expect(ra.entries[0].name).toBe('A’nın');
    const [row] = await sql`select user_id from entries where id = ${e.id}`;
    expect(row.user_id).toBe(a.userId);
  });

  it('validates the payload', async () => {
    const { deviceKey } = await t.register();
    const bad = async (json: unknown) => (await t.req('/sync', { method: 'POST', key: deviceKey, json })).status;
    expect(await bad({ since: 0, entries: [{ ...entry(), rating: 7 }], settings: [] })).toBe(400);
    expect(await bad({ since: 0, entries: [{ ...entry(), id: 'not-a-uuid' }], settings: [] })).toBe(400);
    expect(await bad({ since: -1, entries: [], settings: [] })).toBe(400);
    expect(await bad({ since: 0, entries: Array.from({ length: 501 }, () => entry()), settings: [] })).toBe(400);
    expect(await bad('nope')).toBe(400);
    // Bilinmeyen alanlar (ör. istemcinin `dirty` bayrağı) yok sayılır
    expect(await bad({ since: 0, entries: [{ ...entry(), dirty: 1 }], settings: [] })).toBe(200);
  });

  it('accepts a full 500-entry batch', async () => {
    const { deviceKey } = await t.register();
    const r = await t.sync(deviceKey, { entries: Array.from({ length: 500 }, () => entry()) });
    expect(r.entries).toHaveLength(500);
  });
});
