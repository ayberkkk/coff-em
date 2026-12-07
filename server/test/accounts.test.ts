import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import type { AccountInfo, LoginResponse, PairClaimResponse, PairCodeResponse } from '../../shared/sync';
import { entry, makeApp } from './helpers';
import { testSql } from './env';
import { hashPassword, verifyPassword } from '../src/password';

/**
 * Elle (tarayıcıda) deneme için yerel geliştirme hesabı — yalnızca dev/test veritabanı:
 *   e-posta: test+coffem@example.com
 *   şifre:   DEV_TEST_PASSWORD (aşağıda; rastgele üretildi, gerçek bir sırra ait değil)
 */
export const DEV_TEST_EMAIL = 'test+coffem@example.com';
export const DEV_TEST_PASSWORD = '0p4Jcgo7ja-kiRuv';

const sql = testSql();
const t = makeApp(sql);
afterAll(() => sql.end());

const PW = 'kahve-çekirdeği-42';
const uniqueEmail = () => `Test+${randomUUID().slice(0, 8)}@Example.com`;

const signup = (key: string | undefined, body: unknown) => t.req('/auth/signup', { method: 'POST', key, json: body });
const login = (body: unknown, key?: string, app = t) => app.req('/auth/login', { method: 'POST', key, json: body });

describe('password hashing', () => {
  it('stores params + per-user salt and verifies in constant time', async () => {
    const a = await hashPassword(PW);
    const b = await hashPassword(PW);
    expect(a).toMatch(/^scrypt\$32768\$8\$1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
    expect(a).not.toBe(b); // farklı tuz
    expect(await verifyPassword(PW, a)).toBe(true);
    expect(await verifyPassword(PW + 'x', a)).toBe(false);
    expect(await verifyPassword(PW, 'garbage')).toBe(false);
    expect(await verifyPassword(PW, 'scrypt$1099511627776$8$1$AAAA$BBBB')).toBe(false); // DoS parametresi
  });
});

describe('accounts', () => {
  it('signup attaches email+password to the current anonymous user and keeps its data', async () => {
    const a = await t.register();
    const e = entry({ name: 'Anonimken' });
    await t.sync(a.deviceKey, { entries: [e] });

    const email = uniqueEmail();
    const res = await signup(a.deviceKey, { email, password: PW, displayName: '  Ayşe  ' });
    expect(res.status).toBe(201);
    const body = (await res.json()) as AccountInfo;
    expect(body).toEqual({ userId: a.userId, email: email.toLowerCase(), displayName: 'Ayşe' });

    // Aynı anahtar çalışmaya devam eder, veri yerinde
    const pulled = await t.sync(a.deviceKey, { since: 0 });
    expect(pulled.entries.map((x) => x.id)).toEqual([e.id]);

    // Şifre düz metin saklanmaz
    const [u] = await sql`select email, password_hash, password_updated_at from users where id = ${a.userId}`;
    expect(u.email).toBe(email.toLowerCase());
    expect(u.password_hash).not.toContain(PW);
    expect(u.password_updated_at).toBeTruthy();
  });

  it('signup requires a device key and validates input', async () => {
    expect((await signup(undefined, { email: uniqueEmail(), password: PW })).status).toBe(401);
    const a = await t.register();
    for (const bad of [
      { email: 'not-an-email', password: PW },
      { email: uniqueEmail(), password: 'short' },
      { email: uniqueEmail(), password: 'x'.repeat(129) },
      { email: uniqueEmail(), password: PW, displayName: 'x'.repeat(41) },
      {},
    ]) {
      const res = await signup(a.deviceKey, bad);
      expect(res.status, JSON.stringify(bad)).toBe(400);
      expect(JSON.stringify(await res.json())).not.toContain(PW); // girdi yansıtılmaz
    }
  });

  it('rejects duplicate email (case-insensitive) and a second signup for the same user', async () => {
    const email = uniqueEmail();
    const a = await t.register();
    expect((await signup(a.deviceKey, { email, password: PW })).status).toBe(201);

    const b = await t.register();
    const dup = await signup(b.deviceKey, { email: email.toUpperCase(), password: PW });
    expect(dup.status).toBe(409);
    expect(await dup.json()).toMatchObject({ error: 'email_taken' });

    const again = await signup(a.deviceKey, { email: uniqueEmail(), password: PW });
    expect(again.status).toBe(409);
    expect(await again.json()).toMatchObject({ error: 'already_has_account' });
  });

  it('login with an anonymous device merges its data into the account and re-binds the key', async () => {
    // Hesap (cihaz A)
    const a = await t.register();
    const email = uniqueEmail();
    await signup(a.deviceKey, { email, password: PW, displayName: 'Ali' });
    const aEntry = entry({ name: 'Hesaptaki' });
    const ra = await t.sync(a.deviceKey, { entries: [aEntry], settings: [{ key: 'caffeineLimitMg', value: 300, updatedAt: 100 }] });

    // Yeni cihaz B, anonimken kayıt tutmuş
    const b = await t.register();
    const bEntry = entry({ name: 'Anonim cihazdaki' });
    await t.sync(b.deviceKey, { entries: [bEntry], settings: [{ key: 'caffeineLimitMg', value: 250, updatedAt: 200 }] });

    const res = await login({ email: email.toUpperCase(), password: PW }, b.deviceKey);
    expect(res.status).toBe(200);
    const nb = (await res.json()) as LoginResponse;
    expect(nb).toMatchObject({ userId: a.userId, email: email.toLowerCase(), displayName: 'Ali' });
    expect(nb.deviceKey).not.toBe(b.deviceKey);

    // Eski anonim anahtar ve kullanıcı yok
    expect((await t.req('/auth/me', { key: b.deviceKey })).status).toBe(401);
    const [old] = await sql`select 1 from users where id = ${b.userId}`;
    expect(old).toBeUndefined();

    // Yeni anahtar birleşik veriyi görür; A eski cursor'dan B'nin kaydını çeker
    const all = await t.sync(nb.deviceKey, { since: 0 });
    expect(all.entries.map((e) => e.name).sort()).toEqual(['Anonim cihazdaki', 'Hesaptaki']);
    expect(all.settings.find((s) => s.key === 'caffeineLimitMg')?.value).toBe(250);
    const pulled = await t.sync(a.deviceKey, { since: ra.cursor });
    expect(pulled.entries.map((e) => e.id)).toEqual([bEntry.id]);
  });

  it('login without a key issues a fresh key for the account', async () => {
    const a = await t.register();
    const email = uniqueEmail();
    await signup(a.deviceKey, { email, password: PW });
    const res = await login({ email, password: PW });
    expect(res.status).toBe(200);
    const r = (await res.json()) as LoginResponse;
    expect(r.userId).toBe(a.userId);
    const me = await t.req('/auth/me', { key: r.deviceKey });
    expect(await me.json()).toEqual({ userId: a.userId, email: email.toLowerCase(), displayName: null, isAdmin: false });
    // Eski cihaz da çalışmaya devam eder
    expect((await t.req('/auth/me', { key: a.deviceKey })).status).toBe(200);
  });

  it('wrong password and unknown email get the same generic 401', async () => {
    const a = await t.register();
    const email = uniqueEmail();
    await signup(a.deviceKey, { email, password: PW });
    const b = await t.register();

    const wrong = await login({ email, password: PW + '!' }, b.deviceKey);
    const unknown = await login({ email: uniqueEmail(), password: PW });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(await wrong.json()).toEqual({ error: 'invalid_credentials' });
    expect(await unknown.json()).toEqual({ error: 'invalid_credentials' });
    // Başarısız girişte anonim cihaz olduğu gibi kalır
    expect((await t.req('/auth/me', { key: b.deviceKey })).status).toBe(200);
  });

  it('refuses to merge one account into another (logout first) and blocks pair-claim from an account device', async () => {
    const a = await t.register();
    const emailA = uniqueEmail();
    await signup(a.deviceKey, { email: emailA, password: PW });
    const b = await t.register();
    await signup(b.deviceKey, { email: uniqueEmail(), password: PW });

    const res = await login({ email: emailA, password: PW }, b.deviceKey);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: 'logout_first' });

    const c = await t.register();
    const { code } = (await (await t.req('/pair/code', { method: 'POST', key: c.deviceKey })).json()) as PairCodeResponse;
    const claim = await t.req('/pair/claim', { method: 'POST', key: b.deviceKey, json: { code } });
    expect(claim.status).toBe(409);
    expect(await claim.json()).toMatchObject({ error: 'account_device' });

    // Anonim cihaz bir hesabın koduyla eşleşebilir (hesap korunur)
    const { code: codeA } = (await (await t.req('/pair/code', { method: 'POST', key: a.deviceKey })).json()) as PairCodeResponse;
    const ok = await t.req('/pair/claim', { method: 'POST', key: c.deviceKey, json: { code: codeA } });
    expect(ok.status).toBe(200);
    const r = (await ok.json()) as PairClaimResponse;
    expect(await (await t.req('/auth/me', { key: r.deviceKey })).json()).toMatchObject({ userId: a.userId, email: emailA.toLowerCase() });
  });

  it('me returns anonymous and account info', async () => {
    const a = await t.register();
    expect((await t.req('/auth/me')).status).toBe(401);
    expect(await (await t.req('/auth/me', { key: a.deviceKey })).json()).toEqual({ userId: a.userId, email: null, displayName: null, isAdmin: false });
  });

  it('changes password with the current one', async () => {
    const a = await t.register();
    const email = uniqueEmail();
    const change = (body: unknown, key = a.deviceKey) => t.req('/auth/password', { method: 'POST', key, json: body });

    expect((await change({ current: PW, next: 'yepyeni-şifre' })).status).toBe(409); // hesap yok
    await signup(a.deviceKey, { email, password: PW });

    expect((await change({ current: 'yanlış-şifre', next: 'yepyeni-şifre' })).status).toBe(403);
    expect((await change({ current: PW, next: 'kısa' })).status).toBe(400);
    expect((await change({ current: PW, next: 'yepyeni-şifre' })).status).toBe(204);

    expect((await login({ email, password: PW })).status).toBe(401);
    expect((await login({ email, password: 'yepyeni-şifre' })).status).toBe(200);
  });

  it('logout revokes only this device key', async () => {
    const a = await t.register();
    const email = uniqueEmail();
    await signup(a.deviceKey, { email, password: PW });
    const second = (await (await login({ email, password: PW })).json()) as LoginResponse;
    expect((await t.req('/auth/logout', { method: 'POST', key: second.deviceKey })).status).toBe(204);
    expect((await t.req('/auth/me', { key: second.deviceKey })).status).toBe(401);
    expect((await t.req('/auth/me', { key: a.deviceKey })).status).toBe(200);
  });

  it('rate-limits login per IP and per email, and signup per IP', async () => {
    const a = await t.register();
    const email = uniqueEmail();
    await signup(a.deviceKey, { email, password: PW });

    const perIp = makeApp(sql, { trustProxy: true, rateLimits: { login: { capacity: 2, refillPerSec: 0 } } });
    const from = (ip: string, body: unknown) => perIp.req('/auth/login', { method: 'POST', headers: { 'X-Real-IP': ip }, json: body });
    expect((await from('9.9.9.1', { email, password: 'wrong-1' })).status).toBe(401);
    expect((await from('9.9.9.1', { email, password: 'wrong-2' })).status).toBe(401);
    expect((await from('9.9.9.1', { email, password: PW })).status).toBe(429);
    expect((await from('9.9.9.2', { email, password: PW })).status).toBe(200);

    const perEmail = makeApp(sql, { trustProxy: true, rateLimits: { loginEmail: { capacity: 2, refillPerSec: 0 } } });
    const fromE = (ip: string, body: unknown) => perEmail.req('/auth/login', { method: 'POST', headers: { 'X-Real-IP': ip }, json: body });
    expect((await fromE('8.8.8.1', { email, password: 'wrong-1' })).status).toBe(401);
    expect((await fromE('8.8.8.2', { email: email.toUpperCase(), password: 'wrong-2' })).status).toBe(401);
    expect((await fromE('8.8.8.3', { email, password: PW })).status).toBe(429); // IP değişse de aynı e-posta
    expect((await fromE('8.8.8.3', { email: uniqueEmail(), password: PW })).status).toBe(401); // başka e-posta etkilenmez

    const su = makeApp(sql, { rateLimits: { signup: { capacity: 1, refillPerSec: 0 } } });
    const k1 = await su.register();
    const k2 = await su.register();
    expect((await su.req('/auth/signup', { method: 'POST', key: k1.deviceKey, json: { email: uniqueEmail(), password: PW } })).status).toBe(201);
    expect((await su.req('/auth/signup', { method: 'POST', key: k2.deviceKey, json: { email: uniqueEmail(), password: PW } })).status).toBe(429);
  });
});
