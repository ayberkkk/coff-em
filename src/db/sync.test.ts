import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { CoffemDB, getMeta, setSetting } from './db';
import { addEntry, deleteEntry, listEntries, updateEntry } from './entries';
import { claimPairCode, createPairCode, getPhoto, syncNow, SyncError } from './sync';
import { createFakeServer } from './fakeServer';

const base = { name: 'V60', place: { kind: 'home' as const }, rating: 4 as const, tags: [], caffeineMg: 150, favorite: false, neverAgain: false };

let server: ReturnType<typeof createFakeServer>;
const newDb = async () => { const d = new CoffemDB('t-' + Math.random()); await d.open(); return d; };
let a: CoffemDB;
beforeEach(async () => {
  server = createFakeServer();
  a = await newDb();
});
const deps = (db: CoffemDB) => ({ db, fetch: server.fetch, baseUrl: '/api' });

describe('syncNow', () => {
  it('ilk senkronda anonim kayıt olur, kirli kayıtları gönderir ve temizler', async () => {
    await addEntry(base, a);
    await setSetting('caffeineLimitMg', 300, a);
    const r = await syncNow(deps(a));
    expect(r.pushed).toBe(1);
    expect(server.calls[0]).toBe('POST /auth/register');
    expect(server.entries.size).toBe(1);
    expect(await a.entries.where('dirty').equals(1).count()).toBe(0);
    expect((await a.settings.get('caffeineLimitMg'))!.dirty).toBe(0);
    expect(await getMeta<number>('syncCursor', a)).toBe(r.cursor);
  });

  it('ikinci turda sadece yenileri çeker (cursor)', async () => {
    await addEntry(base, a);
    await syncNow(deps(a));
    const r2 = await syncNow(deps(a));
    expect(r2.pushed).toBe(0);
    expect(r2.pulled).toBe(0);
  });

  it('sunucudaki yeni kaydı ve silmeyi çeker', async () => {
    await syncNow(deps(a));
    const key = (await getMeta<string>('deviceKey', a))!;
    const userId = server.userOf(key)!;
    server.serverWrite(userId, { ...base, id: 'x1', name: 'Uzaktan', createdAt: 1, updatedAt: 10, deletedAt: null });
    await syncNow(deps(a));
    expect((await listEntries(a)).map((e) => e.name)).toEqual(['Uzaktan']);
    server.serverWrite(userId, { ...base, id: 'x1', name: 'Uzaktan', createdAt: 1, updatedAt: 20, deletedAt: 20 });
    await syncNow(deps(a));
    expect(await listEntries(a)).toHaveLength(0);
  });

  it('son yazan kazanır: yerelde daha yeni kirli değişiklik ezilmez', async () => {
    const e = await addEntry(base, a);
    await syncNow(deps(a));
    const userId = server.userOf((await getMeta<string>('deviceKey', a))!)!;
    const old = server.entries.get(e.id)!;
    // Sunucuda eski tarihli bir sürüm, yerelde daha yeni düzenleme
    await updateEntry(e.id, { name: 'Yerel yeni' }, a);
    server.serverWrite(userId, { ...old, name: 'Sunucu eski', updatedAt: old.updatedAt + 1 });
    await syncNow(deps(a));
    expect((await listEntries(a))[0].name).toBe('Yerel yeni');
    expect(server.entries.get(e.id)!.name).toBe('Yerel yeni');
  });

  it('silme mezar taşı olarak gider', async () => {
    const e = await addEntry(base, a);
    await syncNow(deps(a));
    await deleteEntry(e.id, a);
    await syncNow(deps(a));
    expect(server.entries.get(e.id)!.deletedAt).toBeTruthy();
  });

  it('hata olursa kayıtlar kirli kalır ve sonra gönderilir', async () => {
    await syncNow(deps(a));
    await addEntry(base, a);
    server.failOnce();
    await expect(syncNow(deps(a))).rejects.toBeInstanceOf(SyncError);
    expect(await a.entries.where('dirty').equals(1).count()).toBe(1);
    await syncNow(deps(a));
    expect(server.entries.size).toBe(1);
  });

  it('çok sayıda kaydı parça parça gönderir', async () => {
    for (let i = 0; i < 450; i++) await addEntry({ ...base, name: 'k' + i }, a);
    const r = await syncNow(deps(a));
    expect(r.pushed).toBe(450);
    expect(server.calls.filter((c) => c === 'POST /sync')).toHaveLength(3);
  });

  it('fotoğrafları yükler, başka cihaz indirir', async () => {
    await a.photos.add({ id: 'p1', blob: new Blob(['jpg'], { type: 'image/jpeg' }), createdAt: 1, uploaded: 0 });
    const r = await syncNow(deps(a));
    expect(r.photosUploaded).toBe(1);
    expect((await a.photos.get('p1'))!.uploaded).toBe(1);

    const { code } = await createPairCode(deps(a));
    const b = await newDb();
    await claimPairCode(code, deps(b));
    const blob = await getPhoto('p1', deps(b));
    expect(await blob!.text()).toBe('jpg');
  });
});

describe('eşleştirme', () => {
  it('kodla bağlanan cihaz iki tarafın kayıtlarını birleştirir', async () => {
    await addEntry({ ...base, name: 'Telefon A' }, a);
    await syncNow(deps(a));
    const { code } = await createPairCode(deps(a));

    const b = await newDb();
    await addEntry({ ...base, name: 'Telefon B' }, b);
    await syncNow(deps(b)); // B önce kendi anonim hesabıyla senkronlamış olsun
    await claimPairCode(code.toLowerCase() + ' ', deps(b));

    expect((await listEntries(b)).map((e) => e.name).sort()).toEqual(['Telefon A', 'Telefon B']);
    await syncNow(deps(a));
    expect((await listEntries(a)).map((e) => e.name).sort()).toEqual(['Telefon A', 'Telefon B']);
  });
});
