import { afterAll, describe, expect, it } from 'vitest';
import type { PairClaimResponse, PairCodeResponse } from '../../shared/sync';
import { bean, entry, makeApp } from './helpers';
import { testSql } from './env';

const sql = testSql();
const t = makeApp(sql);
afterAll(() => sql.end());

describe('beans sync', () => {
  it('push → pull with cursor; optional fields round-trip', async () => {
    const { deviceKey } = await t.register();
    const full = bean();
    const minimal = bean({ roaster: undefined, regionId: undefined, origin: undefined, process: undefined, name: 'Harman', roast: 'dark' });

    const first = await t.sync(deviceKey, { since: 0, beans: [full, minimal] });
    expect(first.beans).toHaveLength(2);
    expect(first.beans.find((b) => b.id === full.id)).toEqual({ ...full, deletedAt: null });
    const m = first.beans.find((b) => b.id === minimal.id)!;
    expect(m).toEqual({ ...minimal, deletedAt: null, roaster: undefined, regionId: undefined, origin: undefined, process: undefined });
    expect(Object.keys(m)).not.toContain('roaster');
    expect(first.cursor).toBeGreaterThan(0);

    const again = await t.sync(deviceKey, { since: first.cursor });
    expect(again.beans).toEqual([]);
    expect(again.cursor).toBe(first.cursor);

    const finished = { ...full, finished: true, updatedAt: full.updatedAt + 1000 };
    const r = await t.sync(deviceKey, { since: first.cursor, beans: [finished] });
    expect(r.beans.map((b) => b.finished)).toEqual([true]);
    expect(r.cursor).toBeGreaterThan(first.cursor);
  });

  it('old clients without a beans field still sync', async () => {
    const { deviceKey } = await t.register();
    const res = await t.req('/sync', { method: 'POST', key: deviceKey, json: { since: 0, entries: [entry()], settings: [] } });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { beans: unknown[]; entries: unknown[] };
    expect(body.entries).toHaveLength(1);
    expect(body.beans).toEqual([]);
  });

  it('last-write-wins, soft delete, duplicates keep newest', async () => {
    const { deviceKey } = await t.register();
    const b = bean({ updatedAt: 2000, name: 'yeni' });
    const r1 = await t.sync(deviceKey, { beans: [b, { ...b, updatedAt: 1500, name: 'tekrar' }] });
    expect(r1.beans.map((x) => x.name)).toEqual(['yeni']);

    const stale = await t.sync(deviceKey, { since: r1.cursor, beans: [{ ...b, updatedAt: 1000, name: 'eski' }] });
    expect(stale.beans[0].name).toBe('yeni'); // kazanan geri döner
    expect(stale.cursor).toBe(r1.cursor);

    const del = await t.sync(deviceKey, { since: r1.cursor, beans: [{ ...b, updatedAt: 3000, deletedAt: 3000 }] });
    expect(del.beans[0].deletedAt).toBe(3000);
    const older = await t.sync(deviceKey, { since: del.cursor, beans: [{ ...b, updatedAt: 2500, name: 'x' }] });
    expect(older.beans[0].deletedAt).toBe(3000);
  });

  it("another user's bean id cannot be overwritten or read", async () => {
    const a = await t.register();
    const b = await t.register();
    const mine = bean({ updatedAt: 1000, name: 'A’nın' });
    await t.sync(a.deviceKey, { beans: [mine] });

    const rb = await t.sync(b.deviceKey, { beans: [{ ...mine, updatedAt: 9_999_999_999_999, name: 'B ele geçirdi' }] });
    expect(rb.beans).toEqual([]);
    const ra = await t.sync(a.deviceKey, { since: 0 });
    expect(ra.beans.map((x) => x.name)).toEqual(['A’nın']);
    const [row] = await sql`select user_id from beans where id = ${mine.id}`;
    expect(row.user_id).toBe(a.userId);
  });

  it('validates beans', async () => {
    const { deviceKey } = await t.register();
    const bad = async (b: unknown) =>
      (await t.req('/sync', { method: 'POST', key: deviceKey, json: { since: 0, entries: [], settings: [], beans: [b] } })).status;
    expect(await bad({ ...bean(), roast: 'burnt' })).toBe(400);
    expect(await bad({ ...bean(), profile: { acidity: 6, body: 3, sweetness: 3, bitterness: 3 } })).toBe(400);
    expect(await bad({ ...bean(), name: '' })).toBe(400);
    expect(await bad({ ...bean(), id: 'nope' })).toBe(400);
    expect(await bad({ ...bean(), dirty: 1 })).toBe(200);
  });

  it('pair merge moves beans to the target user with new revs', async () => {
    const a = await t.register();
    const b = await t.register();
    const ra = await t.sync(a.deviceKey, { beans: [bean({ name: 'A çekirdeği' })] });
    await t.sync(b.deviceKey, { beans: [bean({ name: 'B çekirdeği' })] });

    const codeRes = await t.req('/pair/code', { method: 'POST', key: a.deviceKey });
    const { code } = (await codeRes.json()) as PairCodeResponse;
    const claim = await t.req('/pair/claim', { method: 'POST', key: b.deviceKey, json: { code } });
    expect(claim.status).toBe(200);
    const nb = (await claim.json()) as PairClaimResponse;
    expect(nb.userId).toBe(a.userId);

    const pulled = await t.sync(a.deviceKey, { since: ra.cursor });
    expect(pulled.beans.map((x) => x.name)).toEqual(['B çekirdeği']);
    const all = await t.sync(nb.deviceKey, { since: 0 });
    expect(all.beans.map((x) => x.name).sort()).toEqual(['A çekirdeği', 'B çekirdeği']);
  });

  it('settings accept arrays (equipment)', async () => {
    const { deviceKey } = await t.register();
    const r = await t.sync(deviceKey, { settings: [{ key: 'equipment', value: ['v60', 'moka'], updatedAt: 5 }] });
    expect(r.settings).toEqual([{ key: 'equipment', value: ['v60', 'moka'], updatedAt: 5 }]);
  });
});
