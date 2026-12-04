import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import Dexie from 'dexie';
import { CoffemDB, getMeta, getSetting, setSetting } from './db';
import { addBean, deleteBean, getBean, listBeans, updateBean, type NewBean } from './beans';
import { claimPairCode, createPairCode, syncNow } from './sync';
import { createFakeServer } from './fakeServer';

const kenya: NewBean = {
  name: 'Kenya AA',
  roaster: 'Kronotrop',
  regionId: 'kenya',
  roast: 'light',
  notes: ['frenk üzümü'],
  profile: { acidity: 5, body: 3, sweetness: 3, bitterness: 1 },
  finished: false,
};

let server: ReturnType<typeof createFakeServer>;
const newDb = async () => { const d = new CoffemDB('b-' + Math.random()); await d.open(); return d; };
const deps = (db: CoffemDB) => ({ db, fetch: server.fetch, baseUrl: '/api' });
let a: CoffemDB;
beforeEach(async () => {
  server = createFakeServer();
  a = await newDb();
});

describe('beans repository', () => {
  it('ekler, listeler (yeniden eskiye), günceller ve yumuşak siler', async () => {
    const first = await addBean({ ...kenya, createdAt: 1 }, a);
    await addBean({ ...kenya, name: 'Brezilya', createdAt: 2 }, a);
    expect((await listBeans(a)).map((b) => b.name)).toEqual(['Brezilya', 'Kenya AA']);
    expect(await a.beans.where('dirty').equals(1).count()).toBe(2);
    expect(first).not.toHaveProperty('dirty');

    await a.beans.update(first.id, { dirty: 0 });
    expect(await updateBean(first.id, { finished: true }, a)).toBe(true);
    expect((await getBean(first.id, a))!.finished).toBe(true);
    expect((await a.beans.get(first.id))!.dirty).toBe(1);

    await deleteBean(first.id, a);
    expect(await getBean(first.id, a)).toBeUndefined();
    expect((await a.beans.get(first.id))!.deletedAt).toBeTruthy();
    expect(await listBeans(a)).toHaveLength(1);
  });

  it('ekipman ayarı varsayılan boş, dizi olarak saklanır', async () => {
    expect(await getSetting('equipment', a)).toEqual([]);
    await setSetting('equipment', ['v60', 'moka'], a);
    expect(await getSetting('equipment', a)).toEqual(['v60', 'moka']);
  });

  it('v1 veritabanı v2ye yükselir, kayıtlar korunur', async () => {
    const name = 'up-' + Math.random();
    const old = new Dexie(name);
    old.version(1).stores({ entries: 'id, createdAt, updatedAt, drinkId, recipeId, rating, dirty', photos: 'id, uploaded', settings: 'key, dirty', meta: 'key' });
    await old.open();
    await old.table('entries').add({ id: 'e1', createdAt: 1, updatedAt: 1, dirty: 0 });
    old.close();
    const d = new CoffemDB(name);
    await d.open();
    expect(await d.entries.count()).toBe(1);
    await addBean(kenya, d);
    expect(await d.beans.count()).toBe(1);
  });
});

describe('beans sync', () => {
  it('kirli kahveleri gönderir, temizler; ayar olarak ekipman gider', async () => {
    const b = await addBean(kenya, a);
    await setSetting('equipment', ['aeropress'], a);
    const r = await syncNow(deps(a));
    expect(r.pushed).toBe(1);
    expect(server.beans.get(b.id)!.name).toBe('Kenya AA');
    expect(await a.beans.where('dirty').equals(1).count()).toBe(0);
    const pushedSettings = server.calls.filter((c) => c === 'POST /sync');
    expect(pushedSettings).toHaveLength(1);
  });

  it('sunucudaki yeni kahveyi ve silmeyi çeker', async () => {
    await syncNow(deps(a));
    const userId = server.userOf((await getMeta<string>('deviceKey', a))!)!;
    const remote = { ...kenya, id: crypto.randomUUID(), name: 'Uzaktan', createdAt: 1, updatedAt: 10, deletedAt: null };
    server.serverWriteBean(userId, remote);
    await syncNow(deps(a));
    expect((await listBeans(a)).map((b) => b.name)).toEqual(['Uzaktan']);
    server.serverWriteBean(userId, { ...remote, updatedAt: 20, deletedAt: 20 });
    await syncNow(deps(a));
    expect(await listBeans(a)).toHaveLength(0);
  });

  it('son yazan kazanır: yerelde daha yeni kirli düzenleme ezilmez', async () => {
    const b = await addBean(kenya, a);
    await syncNow(deps(a));
    const userId = server.userOf((await getMeta<string>('deviceKey', a))!)!;
    const old = server.beans.get(b.id)!;
    await updateBean(b.id, { name: 'Yerel yeni' }, a);
    const { userId: _u, rev: _r, ...wire } = old;
    server.serverWriteBean(userId, { ...wire, name: 'Sunucu eski', updatedAt: old.updatedAt - 1 });
    await syncNow(deps(a));
    expect((await listBeans(a))[0].name).toBe('Yerel yeni');
    expect(server.beans.get(b.id)!.name).toBe('Yerel yeni');
  });

  it('çok sayıda kahveyi parça parça gönderir', async () => {
    for (let i = 0; i < 250; i++) await addBean({ ...kenya, name: 'k' + i }, a);
    const r = await syncNow(deps(a));
    expect(r.pushed).toBe(250);
    expect(server.calls.filter((c) => c === 'POST /sync')).toHaveLength(2);
    expect(server.beans.size).toBe(250);
  });

  it('eşleştirmede iki cihazın kahveleri birleşir', async () => {
    await addBean({ ...kenya, name: 'A kahvesi' }, a);
    await syncNow(deps(a));
    const { code } = await createPairCode(deps(a));

    const b = await newDb();
    await addBean({ ...kenya, name: 'B kahvesi' }, b);
    await syncNow(deps(b));
    await claimPairCode(code, deps(b));

    expect((await listBeans(b)).map((x) => x.name).sort()).toEqual(['A kahvesi', 'B kahvesi']);
    await syncNow(deps(a));
    expect((await listBeans(a)).map((x) => x.name).sort()).toEqual(['A kahvesi', 'B kahvesi']);
  });

  it('beans döndürmeyen eski sunucuyla da çalışır', async () => {
    const legacy: typeof fetch = async (input, init) => {
      const res = await server.fetch(input, init);
      if (!String(input).endsWith('/sync')) return res;
      const { beans: _b, ...rest } = await res.json();
      return new Response(JSON.stringify(rest), { headers: { 'Content-Type': 'application/json' } });
    };
    await addBean(kenya, a);
    await expect(syncNow({ db: a, fetch: legacy, baseUrl: '/api' })).resolves.toMatchObject({ pushed: 1 });
  });
});
