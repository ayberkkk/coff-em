import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { CoffemDB, getMeta, setSetting } from './db';
import { addEntry, listEntries } from './entries';
import { syncNow, SyncError } from './sync';
import { authErrorMessage, changePassword, confirmPasswordReset, getAccount, login, logout, PendingChangesError, pendingCount, refreshAccount, requestPasswordReset, signup } from './auth';
import { createFakeServer } from './fakeServer';

const base = { name: 'V60', place: { kind: 'home' as const }, rating: 4 as const, tags: [], caffeineMg: 150, favorite: false, neverAgain: false };
const PW = 'sabah-iki-fincan';

let server: ReturnType<typeof createFakeServer>;
const newDb = async () => {
  const d = new CoffemDB('auth-' + Math.random());
  await d.open();
  return d;
};
beforeEach(() => {
  server = createFakeServer();
});
const deps = (db: CoffemDB) => ({ db, fetch: server.fetch, baseUrl: '/api' });

describe('hesap (istemci)', () => {
  it('kayıt mevcut anonim kimliğe bağlanır, veriler yedeklenir', async () => {
    const a = await newDb();
    await addEntry(base, a);
    const acc = await signup({ email: 'Ayse@Example.com', password: PW, displayName: 'Ayşe' }, deps(a));
    expect(acc.email).toBe('ayse@example.com');
    expect(await getAccount(deps(a))).toEqual(acc);
    const userId = await getMeta<string>('userId', a);
    expect(acc.userId).toBe(userId);
    expect(server.entries.size).toBe(1); // signup sonrası senkron
    expect(await pendingCount(deps(a))).toBe(0);
  });

  it('başka cihazda giriş: anonim kayıtlar hesaba katılır, iki taraf birleşir', async () => {
    const a = await newDb();
    await addEntry({ ...base, name: 'Hesaptaki' }, a);
    await signup({ email: 'ali@example.com', password: PW }, deps(a));

    const b = await newDb();
    await addEntry({ ...base, name: 'Anonim' }, b);
    await syncNow(deps(b)); // b anonim olarak kayıtlı
    const oldKey = await getMeta<string>('deviceKey', b);

    const acc = await login('ALI@example.com', PW, deps(b));
    expect(acc.email).toBe('ali@example.com');
    expect(await getMeta<string>('deviceKey', b)).not.toBe(oldKey);
    expect(server.userOf(oldKey!)).toBeUndefined();
    expect((await listEntries(b)).map((e) => e.name).sort()).toEqual(['Anonim', 'Hesaptaki']);

    await syncNow(deps(a));
    expect((await listEntries(a)).map((e) => e.name).sort()).toEqual(['Anonim', 'Hesaptaki']);
  });

  it('yanlış şifre: genel hata, yerel kimlik değişmez', async () => {
    const a = await newDb();
    await signup({ email: 'x@example.com', password: PW }, deps(a));
    const b = await newDb();
    await syncNow(deps(b));
    const key = await getMeta<string>('deviceKey', b);
    const err = await login('x@example.com', 'yanlis-sifre', deps(b)).catch((e) => e);
    expect(err).toBeInstanceOf(SyncError);
    expect(authErrorMessage(err)).toBe('E-posta veya şifre hatalı.');
    expect(await getMeta<string>('deviceKey', b)).toBe(key);
  });

  it('me ve şifre değiştirme', async () => {
    const a = await newDb();
    await syncNow(deps(a));
    expect(await refreshAccount(deps(a))).toMatchObject({ email: null });
    await signup({ email: 'm@example.com', password: PW }, deps(a));
    await expect(changePassword({ current: 'yanlis', next: 'yepyeni-sifre' }, deps(a))).rejects.toMatchObject({ status: 403 });
    await changePassword({ current: PW, next: 'yepyeni-sifre' }, deps(a));
    const b = await newDb();
    await expect(login('m@example.com', 'yepyeni-sifre', deps(b))).resolves.toMatchObject({ email: 'm@example.com' });
  });

  it('çıkış: bekleyen değişiklik gönderilemezse durur; force ile yerel veri silinir', async () => {
    const a = await newDb();
    await signup({ email: 'c@example.com', password: PW }, deps(a));
    await addEntry(base, a);
    await setSetting('caffeineLimitMg', 300, a);
    server.failOnce(1);
    const err = await logout(deps(a)).catch((e) => e);
    expect(err).toBeInstanceOf(PendingChangesError);
    expect((err as PendingChangesError).pending).toBe(2);
    expect(await listEntries(a)).toHaveLength(1);

    // İnternet geldi: önce gönderir, sonra temizler
    await logout(deps(a));
    expect(server.entries.size).toBe(1);
    expect(await listEntries(a)).toHaveLength(0);
    expect(await getMeta('deviceKey', a)).toBeUndefined();
    expect(await getAccount(deps(a))).toBeUndefined();

    // Sonraki senkron yeni anonim kimlik açar; hesap verisi gelmez
    await syncNow(deps(a));
    expect(await listEntries(a)).toHaveLength(0);
    // Tekrar giriş: kayıt geri gelir
    await login('c@example.com', PW, deps(a));
    expect(await listEntries(a)).toHaveLength(1);
  });

  it('şifre sıfırlama: bilinmeyen e-posta sessiz; bağlantıyla yeni şifre, diğer cihazlar çıkar, bu cihaz girer', async () => {
    const a = await newDb();
    await addEntry({ ...base, name: 'Hesaptaki' }, a);
    await signup({ email: 'r@example.com', password: PW, displayName: 'Rana' }, deps(a));
    const aKey = await getMeta<string>('deviceKey', a);

    await expect(requestPasswordReset('yok@example.com', deps(a))).resolves.toBeUndefined();
    expect(server.resetMails).toHaveLength(0);
    await requestPasswordReset('R@example.com', deps(a));
    expect(server.resetMails).toHaveLength(1);
    const { token } = server.resetMails[0];

    // Bağlantı başka (anonim) bir cihazda açılır
    const b = await newDb();
    await addEntry({ ...base, name: 'Anonim' }, b);
    await syncNow(deps(b));
    const acc = await confirmPasswordReset(token, 'yepyeni-sifre', deps(b));
    expect(acc).toMatchObject({ email: 'r@example.com', displayName: 'Rana' });
    expect(await getAccount(deps(b))).toEqual(acc);
    expect(server.userOf(aKey!)).toBeUndefined(); // eski cihaz çıkış yaptı
    expect((await listEntries(b)).map((e) => e.name).sort()).toEqual(['Anonim', 'Hesaptaki']);

    // Jeton tek kullanımlık; Türkçe mesaj
    const err = await confirmPasswordReset(token, 'baska-sifre-1', deps(await newDb())).catch((e) => e);
    expect(err).toBeInstanceOf(SyncError);
    expect(authErrorMessage(err)).toMatch(/süresi dolmuş ya da daha önce kullanılmış/);

    const c = await newDb();
    await expect(login('r@example.com', PW, deps(c))).rejects.toMatchObject({ status: 401 });
    await expect(login('r@example.com', 'yepyeni-sifre', deps(c))).resolves.toMatchObject({ email: 'r@example.com' });
  });

  it('şifre sıfırlama: süresi dolmuş bağlantı reddedilir, yerel kimlik değişmez', async () => {
    const a = await newDb();
    await signup({ email: 's@example.com', password: PW }, deps(a));
    await requestPasswordReset('s@example.com', deps(a));
    server.expireResets();
    const b = await newDb();
    await syncNow(deps(b));
    const key = await getMeta<string>('deviceKey', b);
    await expect(confirmPasswordReset(server.resetMails[0].token, 'yepyeni-sifre', deps(b))).rejects.toMatchObject({ code: 'invalid_or_expired_token' });
    expect(await getMeta<string>('deviceKey', b)).toBe(key);
  });

  it('admin e-postasıyla kayıt olan hesapta isAdmin hemen görünür', async () => {
    server = createFakeServer({ adminEmails: ['boss@example.com'] });
    const a = await newDb();
    await signup({ email: 'Boss@Example.com', password: PW }, deps(a));
    expect((await getAccount(deps(a)))?.isAdmin).toBe(true);
  });
});
