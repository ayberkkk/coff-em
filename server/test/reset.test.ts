import { randomUUID } from 'node:crypto';
import { afterAll, describe, expect, it } from 'vitest';
import type { LoginResponse } from '../../shared/sync';
import type { AppOptions } from '../src/app';
import { createMailer, mailConfigFromEnv, passwordResetEmail, type MailMessage } from '../src/mail';
import { sha256 } from '../src/secrets';
import { entry, makeApp } from './helpers';
import { testSql } from './env';

const sql = testSql();
afterAll(() => sql.end());

const PW = 'kahve-çekirdeği-42';
const NEW_PW = 'yepyeni-demleme-77';
const uniqueEmail = () => `reset+${randomUUID().slice(0, 8)}@example.com`;

/** Gönderilen e-postaları ve arka plan işlerini yakalayan uygulama. */
function setup(opts: Partial<AppOptions> = {}) {
  const sent: MailMessage[] = [];
  const tasks: Promise<void>[] = [];
  const t = makeApp(sql, {
    mailer: { send: async (m) => void sent.push(m) },
    appUrl: 'https://coffem.test',
    background: (task) => void tasks.push(task()),
    ...opts,
  });
  const flush = async () => {
    while (tasks.length) await Promise.all(tasks.splice(0));
  };
  const request = (email: string, headers?: Record<string, string>) =>
    t.req('/auth/reset/request', { method: 'POST', json: { email }, headers });
  const confirm = (body: unknown, key?: string) => t.req('/auth/reset/confirm', { method: 'POST', key, json: body });
  const login = (email: string, password: string, key?: string) => t.req('/auth/login', { method: 'POST', key, json: { email, password } });
  const tokenOf = (m: MailMessage) => /#token=([A-Za-z0-9_-]+)/.exec(m.text)![1];

  async function account(displayName: string | null = 'Ayşe') {
    const a = await t.register();
    const email = uniqueEmail();
    const res = await t.req('/auth/signup', { method: 'POST', key: a.deviceKey, json: { email, password: PW, displayName } });
    expect(res.status).toBe(201);
    return { ...a, email };
  }
  return { t, sent, flush, request, confirm, login, tokenOf, account };
}

describe('şifre sıfırlama: istek', () => {
  it('bilinmeyen e-posta: yine 204, e-posta ve kayıt yok', async () => {
    const s = setup();
    const email = uniqueEmail();
    const res = await s.request(email);
    expect(res.status).toBe(204);
    expect(await res.text()).toBe('');
    await s.flush();
    expect(s.sent).toHaveLength(0);
    const [{ n }] = await sql<{ n: number }[]>`
      select count(*)::int as n from password_resets r join users u on u.id = r.user_id where u.email = ${email}`;
    expect(n).toBe(0);
  });

  it('bilinen e-posta: tek jeton (yalnızca özeti) ve Türkçe e-posta; yeni istek eskisini iptal eder', async () => {
    const s = setup();
    const a = await s.account();
    const res = await s.request(a.email.toUpperCase());
    expect(res.status).toBe(204);
    await s.flush();
    expect(s.sent).toHaveLength(1);
    const m = s.sent[0];
    expect(m.to).toBe(a.email);
    expect(m.text).toContain('https://coffem.test/app/sifre-yenile#token=');
    expect(m.text).toContain('30 dakika');
    expect(m.html).toContain('Şifremi yenile');
    expect(m.html).toContain('Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.');
    expect(m.html).toContain('#0F0D0B');
    const token = s.tokenOf(m);
    expect(Buffer.from(token, 'base64url')).toHaveLength(32);

    const rows = await sql<{ token_hash: Buffer; expires_at: Date; created_at: Date; used_at: Date | null; request_ip: string | null }[]>`
      select token_hash, expires_at, created_at, used_at, request_ip from password_resets where user_id = ${a.userId}`;
    expect(rows).toHaveLength(1);
    expect(Buffer.from(rows[0].token_hash).equals(sha256(token))).toBe(true);
    expect(rows[0].used_at).toBeNull();
    const ttl = rows[0].expires_at.getTime() - Date.now();
    expect(ttl).toBeGreaterThan(29 * 60_000);
    expect(ttl).toBeLessThanOrEqual(30 * 60_000);
    const [raw] = await sql`select 1 from password_resets where token_hash = ${Buffer.from(token)}`;
    expect(raw).toBeUndefined();

    // İkinci istek: ilk jeton geçersiz, tek kullanılmamış jeton kalır
    await s.request(a.email);
    await s.flush();
    expect(s.sent).toHaveLength(2);
    const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from password_resets where user_id = ${a.userId} and used_at is null`;
    expect(n).toBe(1);
    const old = await s.confirm({ token, password: NEW_PW });
    expect(old.status).toBe(400);
    expect(await old.json()).toMatchObject({ error: 'invalid_or_expired_token' });
  });

  it('anonim kullanıcıya (e-postasız) e-posta gitmez; geçersiz gövde 400', async () => {
    const s = setup();
    await s.t.register();
    expect((await s.request('not-an-email')).status).toBe(400);
    expect((await s.t.req('/auth/reset/request', { method: 'POST', json: {} })).status).toBe(400);
    await s.flush();
    expect(s.sent).toHaveLength(0);
  });

  it('IP ve e-posta başına hız sınırı', async () => {
    const s = setup({ trustProxy: true, rateLimits: { resetRequest: { capacity: 3, refillPerSec: 0 }, resetRequestEmail: { capacity: 1, refillPerSec: 0 } } });
    const a = await s.account();
    const ip = (x: string) => ({ 'X-Real-IP': x });
    expect((await s.request(a.email, ip('9.9.9.1'))).status).toBe(204);
    // Aynı e-posta, başka IP: e-posta kovası dolu
    expect((await s.request(a.email, ip('9.9.9.2'))).status).toBe(429);
    // Bilinmeyen e-postada da aynı davranış (hesap ele verilmez)
    const ghost = uniqueEmail();
    expect((await s.request(ghost, ip('9.9.9.3'))).status).toBe(204);
    expect((await s.request(ghost, ip('9.9.9.4'))).status).toBe(429);
    // IP kovası: 3 istek, 4.sü 429
    expect((await s.request(uniqueEmail(), ip('9.9.9.1'))).status).toBe(204);
    expect((await s.request(uniqueEmail(), ip('9.9.9.1'))).status).toBe(204);
    expect((await s.request(uniqueEmail(), ip('9.9.9.1'))).status).toBe(429);
    await s.flush();
    expect(s.sent).toHaveLength(1);
  });
});

describe('şifre sıfırlama: onay', () => {
  it('geçerli jeton: şifre değişir, tüm eski cihazlar çıkar, bu cihaz girer ve anonim verisi katılır; jeton tek kullanımlık', async () => {
    const s = setup();
    const a = await s.account('Ali');
    // Hesabın ikinci cihazı
    const other = (await (await s.login(a.email, PW)).json()) as LoginResponse;
    await s.t.sync(a.deviceKey, { entries: [entry({ name: 'Hesaptaki' })] });

    await s.request(a.email);
    await s.flush();
    const token = s.tokenOf(s.sent[0]);

    // Bağlantıyı açan cihaz anonim ve bir kaydı var
    const c = await s.t.register();
    await s.t.sync(c.deviceKey, { entries: [entry({ name: 'Anonim' })] });

    const res = await s.confirm({ token, password: NEW_PW }, c.deviceKey);
    expect(res.status).toBe(200);
    const body = (await res.json()) as LoginResponse;
    expect(body).toMatchObject({ userId: a.userId, email: a.email, displayName: 'Ali' });
    expect(body.deviceKey).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(JSON.stringify(body)).not.toContain(NEW_PW);

    // Eski anahtarların hepsi iptal (hesabınkiler + sunulan anonim anahtar)
    for (const key of [a.deviceKey, other.deviceKey, c.deviceKey]) expect((await s.t.req('/auth/me', { key })).status).toBe(401);
    const keys = await sql`select 1 from device_keys where user_id = ${a.userId}`;
    expect(keys).toHaveLength(1);
    const [gone] = await sql`select 1 from users where id = ${c.userId}`;
    expect(gone).toBeUndefined();

    // Yeni anahtar birleşik veriyi görür
    const pulled = await s.t.sync(body.deviceKey, { since: 0 });
    expect(pulled.entries.map((e) => e.name).sort()).toEqual(['Anonim', 'Hesaptaki']);

    // Yeni şifre çalışır, eskisi çalışmaz
    expect((await s.login(a.email, PW)).status).toBe(401);
    expect((await s.login(a.email, NEW_PW)).status).toBe(200);

    // Jeton tek kullanımlık
    const again = await s.confirm({ token, password: 'baska-bir-sifre-1' });
    expect(again.status).toBe(400);
    expect(await again.json()).toMatchObject({ error: 'invalid_or_expired_token' });
    const [row] = await sql<{ used_at: Date | null }[]>`select used_at from password_resets where token_hash = ${sha256(token)}`;
    expect(row.used_at).toBeTruthy();
  });

  it('Bearer olmadan da çalışır', async () => {
    const s = setup();
    const a = await s.account();
    await s.request(a.email);
    await s.flush();
    const res = await s.confirm({ token: s.tokenOf(s.sent[0]), password: NEW_PW });
    expect(res.status).toBe(200);
    expect(((await res.json()) as LoginResponse).userId).toBe(a.userId);
  });

  it('süresi dolmuş, uydurma ve biçimsiz jetonlar reddedilir; şifre kuralları geçerli', async () => {
    const s = setup();
    const a = await s.account();
    await s.request(a.email);
    await s.flush();
    const token = s.tokenOf(s.sent[0]);

    const short = await s.confirm({ token, password: 'kisa' });
    expect(short.status).toBe(400);
    expect(await short.json()).toMatchObject({ error: 'invalid_body' });
    expect((await s.confirm({ token, password: 'x'.repeat(129) })).status).toBe(400);

    for (const bad of ['x'.repeat(43), 'short', token + '!']) {
      const r = await s.confirm({ token: bad, password: NEW_PW });
      expect(r.status).toBe(400);
      expect(await r.json()).toMatchObject({ error: 'invalid_or_expired_token' });
    }

    await sql`update password_resets set expires_at = now() - interval '1 second' where token_hash = ${sha256(token)}`;
    const expired = await s.confirm({ token, password: NEW_PW });
    expect(expired.status).toBe(400);
    expect(await expired.json()).toMatchObject({ error: 'invalid_or_expired_token' });
    expect((await s.login(a.email, PW)).status).toBe(200); // şifre değişmedi
  });

  it('başka bir hesaba bağlı cihaz: 409 logout_first, jeton harcanmaz', async () => {
    const s = setup();
    const a = await s.account();
    const b = await s.account();
    await s.request(a.email);
    await s.flush();
    const token = s.tokenOf(s.sent[0]);
    const res = await s.confirm({ token, password: NEW_PW }, b.deviceKey);
    expect(res.status).toBe(409);
    expect((await s.confirm({ token, password: NEW_PW })).status).toBe(200);
  });

  it('onay IP başına hız sınırlı', async () => {
    const s = setup({ rateLimits: { resetConfirm: { capacity: 2, refillPerSec: 0 } } });
    const body = { token: 'y'.repeat(43), password: NEW_PW };
    expect((await s.confirm(body)).status).toBe(400);
    expect((await s.confirm(body)).status).toBe(400);
    expect((await s.confirm(body)).status).toBe(429);
  });
});

describe('mail', () => {
  it('SMTP yoksa geliştirmede bağlantı konsola yazılır, üretimde yazılmaz', async () => {
    const msg = passwordResetEmail({ appUrl: 'http://localhost:8080', token: 'T'.repeat(43), name: '<b>Ali</b>', ttlMinutes: 30 });
    expect(msg.link).toBe(`http://localhost:8080/app/sifre-yenile#token=${'T'.repeat(43)}`);
    expect(msg.html).not.toContain('<b>Ali</b>'); // HTML kaçışı
    expect(msg.html).toContain('&lt;b&gt;Ali&lt;/b&gt;');

    const devLog: string[] = [];
    const dev = createMailer({ ...mailConfigFromEnv({}), production: false }, { log: (l) => devLog.push(l) });
    await dev.send({ to: 'a@example.com', ...msg });
    expect(devLog[0]).toMatch(/SMTP_URL/);
    expect(devLog.join('\n')).toContain(msg.link);

    const prodLog: string[] = [];
    const prod = createMailer({ ...mailConfigFromEnv({ NODE_ENV: 'production' }) }, { log: (l) => prodLog.push(l) });
    await prod.send({ to: 'a@example.com', ...msg });
    expect(prodLog.join('\n')).not.toContain(msg.link);
  });

  it('nodemailer taşıyıcısıyla gönderir', async () => {
    const cfg = mailConfigFromEnv({ APP_URL: 'https://x.test/', MAIL_FROM: "Coff'em <no-reply@x.test>" });
    expect(cfg.appUrl).toBe('https://x.test');
    const m = createMailer(cfg, { transport: { jsonTransport: true }, log: () => {} });
    await expect(m.send({ to: 'a@example.com', subject: 's', text: 't', html: '<p>h</p>' })).resolves.toBeUndefined();
  });
});
