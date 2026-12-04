import { afterAll, describe, expect, it } from 'vitest';
import type { PairClaimResponse, PairCodeResponse } from '../../shared/sync';
import { entry, makeApp } from './helpers';
import { testSql } from './env';

const sql = testSql();
const t = makeApp(sql);
afterAll(() => sql.end());

async function newCode(key: string): Promise<PairCodeResponse> {
  const res = await t.req('/pair/code', { method: 'POST', key });
  expect(res.status).toBe(201);
  return (await res.json()) as never;
}
const claim = (code: string, key?: string) => t.req('/pair/claim', { method: 'POST', key, json: { code } });

describe('pairing', () => {
  it('creates a human-friendly code and claims it once', async () => {
    const a = await t.register();
    const { code, expiresAt } = await newCode(a.deviceKey);
    expect(code).toMatch(/^COFF-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
    expect(expiresAt - Date.now()).toBeGreaterThan(9 * 60_000);
    expect(expiresAt - Date.now()).toBeLessThanOrEqual(10 * 60_000);

    // Küçük harf / boşluk / öneksiz yazım da kabul edilir
    const typed = ` ${code.slice(5).toLowerCase().replace('-', ' ')} `;
    const res = await claim(typed);
    expect(res.status).toBe(200);
    const b = (await res.json()) as PairClaimResponse;
    expect(b.userId).toBe(a.userId);
    expect(b.deviceKey).not.toBe(a.deviceKey);

    // Yeni anahtar aynı kullanıcının verisini görür
    const e = entry();
    await t.sync(a.deviceKey, { entries: [e] });
    const pulled = await t.sync(b.deviceKey, { since: 0 });
    expect(pulled.entries.map((x) => x.id)).toEqual([e.id]);

    // Tek kullanımlık
    expect((await claim(code)).status).toBe(400);
  });

  it('rejects expired and unknown codes', async () => {
    const a = await t.register();
    const { code } = await newCode(a.deviceKey);
    await sql`update pair_codes set expires_at = now() - interval '1 second' where user_id = ${a.userId}`;
    const res = await claim(code);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: 'invalid_or_expired_code' });

    expect((await claim('COFF-2222-2222')).status).toBe(400);
    expect((await claim('COFF-0000-OOOO')).status).toBe(400); // alfabede olmayan karakterler
    expect((await t.req('/pair/claim', { method: 'POST', json: {} })).status).toBe(400);
  });

  it('stores only a hash of the code', async () => {
    const a = await t.register();
    const { code } = await newCode(a.deviceKey);
    const rows = await sql`select encode(code_hash, 'escape') as h from pair_codes where user_id = ${a.userId}`;
    expect(rows).toHaveLength(1);
    expect(rows[0].h).not.toContain(code.slice(5, 9));
  });

  it('rate-limits claim per IP', async () => {
    const limited = makeApp(sql, { rateLimits: { claim: { capacity: 3, refillPerSec: 0 } } });
    const statuses = [];
    for (let i = 0; i < 5; i++) {
      statuses.push((await limited.req('/pair/claim', { method: 'POST', json: { code: 'COFF-2222-2222' } })).status);
    }
    expect(statuses).toEqual([400, 400, 400, 429, 429]);
  });

  it('claiming with an existing key merges that anonymous user into the target', async () => {
    const a = await t.register();
    const b = await t.register();

    // A'nın verisi
    const aEntry = entry({ name: 'A kahvesi' });
    const ra = await t.sync(a.deviceKey, {
      entries: [aEntry],
      settings: [
        { key: 'caffeineLimitMg', value: 300, updatedAt: 100 },
        { key: 'onlyA', value: 'a', updatedAt: 100 },
      ],
    });

    // B kendi anonim kullanıcısıyla senkronlamış
    const bEntries = [entry({ name: 'B bir' }), entry({ name: 'B iki', deletedAt: 5, updatedAt: 5 })];
    await t.sync(b.deviceKey, {
      entries: bEntries,
      settings: [
        { key: 'caffeineLimitMg', value: 250, updatedAt: 200 }, // daha yeni → kazanır
        { key: 'onlyA', value: 'b-old', updatedAt: 50 }, // daha eski → kaybeder
        { key: 'onlyB', value: 'b', updatedAt: 1 },
      ],
    });
    const photoId = crypto.randomUUID();
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    expect((await t.req(`/photos/${photoId}`, { method: 'PUT', key: b.deviceKey, headers: { 'Content-Type': 'image/png' }, body: png })).status).toBe(204);

    // B, A'nın kodunu kendi anahtarıyla claim eder
    const { code } = await newCode(a.deviceKey);
    const res = await claim(code, b.deviceKey);
    expect(res.status).toBe(200);
    const nb = (await res.json()) as PairClaimResponse;
    expect(nb.userId).toBe(a.userId);

    // A'nın diğer cihazı eski cursor'dan B'nin kayıtlarını (taşınma ile yeni rev almış) çeker
    const pulled = await t.sync(a.deviceKey, { since: ra.cursor });
    expect(pulled.entries.map((e) => e.name).sort()).toEqual(['B bir', 'B iki']);
    expect(pulled.entries.find((e) => e.name === 'B iki')?.deletedAt).toBe(5);
    const settings = Object.fromEntries(pulled.settings.map((s) => [s.key, s.value]));
    expect(settings).toEqual({ caffeineLimitMg: 250, onlyB: 'b' });
    const all = await t.sync(a.deviceKey, { since: 0 });
    expect(all.entries).toHaveLength(3);
    expect(Object.fromEntries(all.settings.map((s) => [s.key, s.value]))).toEqual({ caffeineLimitMg: 250, onlyA: 'a', onlyB: 'b' });

    // Fotoğraf da taşındı
    const photo = await t.req(`/photos/${photoId}`, { key: a.deviceKey });
    expect(photo.status).toBe(200);
    expect(Buffer.from(await photo.arrayBuffer()).equals(png)).toBe(true);

    // B'nin eski anahtarı silindi, eski anonim kullanıcı da
    expect((await t.req('/sync', { method: 'POST', key: b.deviceKey, json: { since: 0, entries: [], settings: [] } })).status).toBe(401);
    const [oldUser] = await sql`select 1 from users where id = ${b.userId}`;
    expect(oldUser).toBeUndefined();

    // B'nin yeni anahtarıyla push'lar çalışır ve A'ya ulaşır
    const edited = { ...bEntries[0], rating: 2 as const, updatedAt: bEntries[0].updatedAt + 1 };
    const rb = await t.sync(nb.deviceKey, { since: all.cursor, entries: [edited] });
    expect(rb.entries.map((e) => e.rating)).toEqual([2]);
    const ra2 = await t.sync(a.deviceKey, { since: all.cursor });
    expect(ra2.entries.map((e) => [e.id, e.rating])).toEqual([[edited.id, 2]]);
  });

  it("merge re-binds the old user's other device keys to the target", async () => {
    const a = await t.register();
    const b = await t.register();
    const { code: bCode } = await newCode(b.deviceKey);
    const b2 = (await (await claim(bCode)).json()) as PairClaimResponse; // B'nin ikinci cihazı
    expect(b2.userId).toBe(b.userId);
    const bEntry = entry({ name: 'B2 kaydı' });
    await t.sync(b2.deviceKey, { entries: [bEntry] });

    const { code } = await newCode(a.deviceKey);
    expect((await claim(code, b.deviceKey)).status).toBe(200);

    // Eski kullanıcı silindi, sunulan anahtar geçersiz, B2'nin anahtarı artık A'ya bağlı
    const [u] = await sql`select 1 from users where id = ${b.userId}`;
    expect(u).toBeUndefined();
    expect((await t.req('/sync', { method: 'POST', key: b.deviceKey, json: { since: 0, entries: [], settings: [] } })).status).toBe(401);
    const keys = await sql`select user_id from device_keys where user_id in (${a.userId}, ${b.userId})`;
    expect(keys.map((k) => k.user_id)).toEqual([a.userId, a.userId, a.userId]); // A, B'nin yeni anahtarı, B2

    // B2 çalışmaya devam eder: birleşik veriyi görür, push'ları A'ya ulaşır
    const aEntry = entry({ name: 'A kaydı' });
    const ra = await t.sync(a.deviceKey, { entries: [aEntry] });
    const r2 = await t.sync(b2.deviceKey, { since: 0 });
    expect(r2.entries.map((e) => e.name).sort()).toEqual(['A kaydı', 'B2 kaydı']);
    const edited = { ...bEntry, rating: 1 as const, updatedAt: bEntry.updatedAt + 1 };
    await t.sync(b2.deviceKey, { since: r2.cursor, entries: [edited] });
    const pulled = await t.sync(a.deviceKey, { since: ra.cursor });
    expect(pulled.entries.map((e) => [e.id, e.rating])).toEqual([[bEntry.id, 1]]);
  });

  it('claiming with an invalid key behaves like an anonymous claim; same-user key is a no-op merge', async () => {
    const a = await t.register();
    const { code } = await newCode(a.deviceKey);
    const res = await claim(code, 'z'.repeat(43));
    expect(res.status).toBe(200);
    expect(((await res.json()) as PairClaimResponse).userId).toBe(a.userId);

    const e = entry();
    await t.sync(a.deviceKey, { entries: [e] });
    const { code: code2 } = await newCode(a.deviceKey);
    const res2 = await claim(code2, a.deviceKey);
    expect(res2.status).toBe(200);
    expect((await t.sync(a.deviceKey, { since: 0 })).entries.map((x) => x.id)).toEqual([e.id]);
  });
});
