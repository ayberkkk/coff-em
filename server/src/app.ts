import type { Fragment } from 'postgres';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getConnInfo } from '@hono/node-server/conninfo';
import { z } from 'zod';
import { PASSWORD_RESET_TTL_MIN, type AccountInfo, type AdminAction, type AdminAuditEntry, type AdminOverview, type AdminUserDetail, type AdminUserFilter, type AdminUsersResponse, type LoginResponse, type PairCodeResponse, type RegisterResponse, type SignupResponse, type SyncResponse } from '../../shared/sync';
import type { Sql, Tx } from './db';
import { passwordResetEmail, type Mailer } from './mail';
import { absorbUser } from './pair';
import { dummyHash, hashPassword, verifyPassword } from './password';
import { RateLimiter, type BucketOptions } from './rate-limit';
import { loginSchema, pairClaimSchema, passwordChangeSchema, passwordResetConfirmSchema, passwordResetRequestSchema, signupSchema, syncRequestSchema } from './schemas';
import { newDeviceKey, newPairCode, newResetToken, normalizePairCode, sha256 } from './secrets';
import { beanFromRow, fromRow, runSync } from './sync';

export const PAIR_CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface AppOptions {
  sql: Sql;
  /** true ise istemci IP'si nginx'in koyduğu X-Real-IP'den okunur. */
  trustProxy?: boolean;
  rateLimits?: {
    register?: BucketOptions;
    claim?: BucketOptions;
    /** Hesap açma, IP başına */
    signup?: BucketOptions;
    /** Giriş, IP başına */
    login?: BucketOptions;
    /** Giriş, e-posta başına (IP değiştiren deneme yanılmaya karşı) */
    loginEmail?: BucketOptions;
    /** Şifre değiştirme, kullanıcı başına */
    password?: BucketOptions;
    /** Şifre sıfırlama isteği, IP başına */
    resetRequest?: BucketOptions;
    /** Şifre sıfırlama isteği, e-posta başına (posta kutusu bombardımanına karşı) */
    resetRequestEmail?: BucketOptions;
    /** Şifre sıfırlama onayı (jeton deneme), IP başına */
    resetConfirm?: BucketOptions;
  };
  /** Şifre sıfırlama e-postaları. Yoksa e-posta gönderilmez (yalnızca log). */
  mailer?: Mailer;
  /** E-postadaki bağlantıların kökü, örn. https://coffem.example.com */
  appUrl?: string;
  /**
   * Yanıttan sonra arka planda yapılacak iş (sıfırlama e-postası). Varsayılan: çalıştır, hatayı logla.
   * Testler bekleyebilmek için kendi kuyruğunu verir.
   */
  background?: (task: () => Promise<void>) => void;
  log?: (msg: string) => void;
  /** Süper admin e-postaları (küçük harf). Boşsa admin yok. */
  adminEmails?: string[];
}

/** ADMIN_EMAILS ortam değişkeni: virgülle ayrılmış, boşluk kırpılır, küçük harfe çevrilir. */
export function parseAdminEmails(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

type Env = { Variables: { userId: string } };

const json400 = (c: Context, error: string, issues?: unknown) => c.json({ error, issues }, 400);

export const PASSWORD_RESET_TTL_MS = PASSWORD_RESET_TTL_MIN * 60 * 1000;

export function createApp({ sql, trustProxy = false, rateLimits = {}, mailer, appUrl = 'http://localhost:8080', background, log = console.log, adminEmails = [] }: AppOptions) {
  const runInBackground =
    background ??
    ((task: () => Promise<void>) => {
      void task().catch((err: Error) => log(`background error: ${err.message}`));
    });
  // Varsayılanlar: IP başına kayıt 10 patlama + saatte ~10; claim 10 patlama + dakikada 2.
  const registerLimiter = new RateLimiter(rateLimits.register ?? { capacity: 10, refillPerSec: 10 / 3600 });
  const claimLimiter = new RateLimiter(rateLimits.claim ?? { capacity: 10, refillPerSec: 2 / 60 });
  // Hesaplar: sıkı. IP başına hesap açma 5 + saatte 5; giriş IP başına 10 + 15 dk'da 10,
  // e-posta başına 5 + 15 dk'da 5; şifre değiştirme kullanıcı başına 5 + 15 dk'da 5.
  const signupLimiter = new RateLimiter(rateLimits.signup ?? { capacity: 5, refillPerSec: 5 / 3600 });
  const loginLimiter = new RateLimiter(rateLimits.login ?? { capacity: 10, refillPerSec: 10 / 900 });
  const loginEmailLimiter = new RateLimiter(rateLimits.loginEmail ?? { capacity: 5, refillPerSec: 5 / 900 });
  const passwordLimiter = new RateLimiter(rateLimits.password ?? { capacity: 5, refillPerSec: 5 / 900 });
  // Sıfırlama: istek IP başına 5 + saatte 5, e-posta başına 3 + saatte 3; onay IP başına 10 + 15 dk'da 10.
  const resetRequestLimiter = new RateLimiter(rateLimits.resetRequest ?? { capacity: 5, refillPerSec: 5 / 3600 });
  const resetEmailLimiter = new RateLimiter(rateLimits.resetRequestEmail ?? { capacity: 3, refillPerSec: 3 / 3600 });
  const resetConfirmLimiter = new RateLimiter(rateLimits.resetConfirm ?? { capacity: 10, refillPerSec: 10 / 900 });

  const clientIp = (c: Context) => {
    if (trustProxy) {
      const ip = c.req.header('x-real-ip');
      if (ip) return ip;
    }
    try {
      return getConnInfo(c).remote.address ?? 'unknown';
    } catch {
      return 'unknown'; // app.request() ile testte soket yok
    }
  };

  const limit = (limiter: RateLimiter): MiddlewareHandler => async (c, next) => {
    if (!limiter.take(clientIp(c))) return c.json({ error: 'rate_limited' }, 429);
    await next();
  };

  const bearer = (c: Context) => /^Bearer ([A-Za-z0-9_-]{20,200})$/.exec(c.req.header('authorization') ?? '')?.[1];

  /** Anahtarı doğrular, last_seen_at'i günceller. Anahtar asla loglanmaz. */
  const userForKey = async (key: string): Promise<string | undefined> => {
    const [row] = await sql<{ user_id: string }[]>`
      update device_keys set last_seen_at = now() where key_hash = ${sha256(key)} returning user_id`;
    return row?.user_id;
  };

  const auth: MiddlewareHandler<Env> = async (c, next) => {
    const key = bearer(c);
    const userId = key && (await userForKey(key));
    if (!userId) return c.json({ error: 'unauthorized' }, 401);
    c.set('userId', userId);
    await next();
  };

  const admins = new Set(adminEmails.map((e) => e.toLowerCase()));
  const isAdminEmail = (email: string | null | undefined) => !!email && admins.has(email);

  /** Admin uçları: yetkisiz herkes (anahtarsız dahil) 404 görür, uç varlığı belli olmaz. */
  const adminOnly: MiddlewareHandler<Env> = async (c, next) => {
    const key = bearer(c);
    const userId = key && (await userForKey(key));
    if (!userId || !isAdminEmail((await accountOf(userId))?.email)) return c.json({ error: 'not_found' }, 404);
    c.set('userId', userId);
    await next();
  };

  const readJson = async (c: Context) => {
    try {
      return await c.req.json();
    } catch {
      return undefined;
    }
  };

  const app = new Hono<Env>().basePath('/api');

  app.use(async (c, next) => {
    const t = performance.now();
    await next();
    // Yalnızca yöntem, yol ve durum: başlıklar (Authorization) loglanmaz.
    log(`${c.req.method} ${c.req.path} ${c.res.status} ${Math.round(performance.now() - t)}ms`);
  });

  app.onError((err, c) => {
    log(`error ${c.req.method} ${c.req.path}: ${err.message}`);
    return c.json({ error: 'internal' }, 500);
  });
  app.notFound((c) => c.json({ error: 'not_found' }, 404));

  app.get('/health', async (c) => {
    try {
      await sql`select 1`;
      return c.json({ ok: true });
    } catch {
      return c.json({ ok: false }, 503);
    }
  });

  app.post('/auth/register', limit(registerLimiter), async (c) => {
    const deviceKey = newDeviceKey();
    const userId = await sql.begin(async (tx) => {
      const [u] = await tx<{ id: string }[]>`insert into users default values returning id`;
      await tx`insert into device_keys (key_hash, user_id) values (${sha256(deviceKey)}, ${u.id})`;
      return u.id;
    });
    return c.json({ userId, deviceKey } satisfies RegisterResponse, 201);
  });

  const tooMany = (c: Context) => c.json({ error: 'rate_limited' }, 429);
  const accountOf = async (userId: string) => {
    const [u] = await sql<{ email: string | null; display_name: string | null }[]>`
      select email, display_name from users where id = ${userId}`;
    return u;
  };

  /** Bearer opsiyonel (giriş, şifre sıfırlama): bu cihazın şu anki anahtarı ve kullanıcısı. */
  const presentedDevice = async (c: Context) => {
    const key = bearer(c);
    const userId = key ? await userForKey(key) : undefined;
    const hasAccount = userId ? !!(await accountOf(userId))?.email : false;
    return {
      key,
      userId,
      /** Cihaz başka bir hesaba bağlıysa (anonim değilse) katmak o hesabı silerdi. */
      conflictsWith: (target: string) => !!userId && userId !== target && hasAccount,
    };
  };

  /**
   * Bu cihazı hedef hesaba bağlar ve yeni anahtar döndürür. Anonim kullanıcının verisi hesaba
   * katılır (pair/claim gibi), sunulan eski anahtar silinir.
   */
  const bindDevice = async (tx: Tx, target: string, presented: { key?: string; userId?: string }) => {
    const { key, userId } = presented;
    if (userId && key) {
      if (userId !== target) await absorbUser(tx, userId, sha256(key), target);
      else await tx`delete from device_keys where key_hash = ${sha256(key)}`;
    }
    const deviceKey = newDeviceKey();
    await tx`insert into device_keys (key_hash, user_id) values (${sha256(deviceKey)}, ${target})`;
    return deviceKey;
  };

  // --- Hesaplar --- Şifreler asla loglanmaz (log yalnızca yöntem/yol/durum yazar).

  app.post('/auth/signup', limit(signupLimiter), auth, async (c) => {
    const parsed = signupSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues.map(({ path, code }) => ({ path, code })));
    const { email, password, displayName } = parsed.data;
    if (!loginEmailLimiter.take(`signup:${email}`)) return tooMany(c);
    const userId = c.get('userId');

    const current = await accountOf(userId);
    if (current?.email) return c.json({ error: 'already_has_account' }, 409);
    const hash = await hashPassword(password);
    try {
      const [u] = await sql<{ id: string }[]>`
        update users set email = ${email}, password_hash = ${hash}, display_name = ${displayName},
          password_updated_at = now()
        where id = ${userId} and email is null
        returning id`;
      if (!u) return c.json({ error: 'already_has_account' }, 409);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') return c.json({ error: 'email_taken' }, 409);
      throw err;
    }
    return c.json({ userId, email, displayName } satisfies SignupResponse, 201);
  });

  app.post('/auth/login', limit(loginLimiter), async (c) => {
    const parsed = loginSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues.map(({ path, code }) => ({ path, code })));
    const { email, password } = parsed.data;
    if (!loginEmailLimiter.take(email)) return tooMany(c);

    const [u] = await sql<{ id: string; password_hash: string; display_name: string | null }[]>`
      select id, password_hash, display_name from users where email = ${email}`;
    // Bilinmeyen e-postada da aynı maliyette doğrulama: yanıt süresi hesabı ele vermesin.
    const ok = await verifyPassword(password, u?.password_hash ?? (await dummyHash()));
    if (!u || !ok) return c.json({ error: 'invalid_credentials' }, 401);

    const presented = await presentedDevice(c);
    if (presented.conflictsWith(u.id)) return c.json({ error: 'logout_first' }, 409);
    const deviceKey = await sql.begin((tx) => bindDevice(tx, u.id, presented));
    return c.json({ userId: u.id, deviceKey, email, displayName: u.display_name } satisfies LoginResponse, 200);
  });

  // --- Şifre sıfırlama --- Jetonlar ve şifreler asla loglanmaz; yalnızca jetonun SHA-256 özeti saklanır.

  app.post('/auth/reset/request', limit(resetRequestLimiter), async (c) => {
    const parsed = passwordResetRequestSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues.map(({ path, code }) => ({ path, code })));
    const { email } = parsed.data;
    if (!resetEmailLimiter.take(email)) return tooMany(c);
    const ip = clientIp(c);
    // Hesap olsun olmasın aynı yanıt, aynı anda: asıl iş yanıttan sonra yapılır (süre hesabı ele vermez).
    runInBackground(async () => {
      const [u] = await sql<{ id: string; display_name: string | null }[]>`
        select id, display_name from users where email = ${email} and password_hash is not null`;
      if (!u) return;
      const token = newResetToken();
      await sql.begin(async (tx) => {
        // Önceki kullanılmamış bağlantılar geçersiz; eskiyen kayıtlar temizlenir.
        await tx`delete from password_resets where user_id = ${u.id} and used_at is null`;
        await tx`delete from password_resets where expires_at < now() - interval '7 days'`;
        await tx`
          insert into password_resets (user_id, token_hash, expires_at, request_ip)
          values (${u.id}, ${sha256(token)}, ${new Date(Date.now() + PASSWORD_RESET_TTL_MS)}, ${ip})`;
      });
      if (!mailer) {
        log('warning: mailer yok, sıfırlama e-postası gönderilmedi');
        return;
      }
      const msg = passwordResetEmail({ appUrl, token, name: u.display_name, ttlMinutes: PASSWORD_RESET_TTL_MIN });
      await mailer.send({ to: email, subject: msg.subject, text: msg.text, html: msg.html });
    });
    return c.body(null, 204);
  });

  app.post('/auth/reset/confirm', limit(resetConfirmLimiter), async (c) => {
    const parsed = passwordResetConfirmSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues.map(({ path, code }) => ({ path, code })));
    const { token, password } = parsed.data;
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return json400(c, 'invalid_or_expired_token');
    const tokenHash = sha256(token);

    const [pending] = await sql<{ user_id: string }[]>`
      select user_id from password_resets
      where token_hash = ${tokenHash} and used_at is null and expires_at > now()`;
    if (!pending) return json400(c, 'invalid_or_expired_token');
    const presented = await presentedDevice(c);
    if (presented.conflictsWith(pending.user_id)) return c.json({ error: 'logout_first' }, 409);

    const hash = await hashPassword(password);
    const result = await sql.begin(async (tx) => {
      // Tek kullanım: koşullu UPDATE atomik; eşzamanlı iki onaydan yalnızca biri satır alır.
      const [r] = await tx<{ user_id: string }[]>`
        update password_resets set used_at = now()
        where token_hash = ${tokenHash} and used_at is null and expires_at > now()
        returning user_id`;
      if (!r) return null;
      const [u] = await tx<{ email: string; display_name: string | null }[]>`
        update users set password_hash = ${hash}, password_updated_at = now()
        where id = ${r.user_id} and email is not null
        returning email, display_name`;
      if (!u) return null;
      await tx`delete from password_resets where user_id = ${r.user_id} and used_at is null`;
      // Her yerden çıkış: hesabın tüm cihaz anahtarları iptal.
      await tx`delete from device_keys where user_id = ${r.user_id}`;
      const deviceKey = await bindDevice(tx, r.user_id, presented);
      return { userId: r.user_id, deviceKey, email: u.email, displayName: u.display_name } satisfies LoginResponse;
    });
    if (!result) return json400(c, 'invalid_or_expired_token');
    return c.json(result, 200);
  });

  app.get('/auth/me', auth, async (c) => {
    const userId = c.get('userId');
    const u = await accountOf(userId);
    return c.json({ userId, email: u?.email ?? null, displayName: u?.display_name ?? null, isAdmin: isAdminEmail(u?.email) } satisfies AccountInfo);
  });

  type AdminUserRow = { id: string; email: string | null; display_name: string | null; created_at: Date; last_seen_at: Date | null; entry_count: number; device_count: number };
  /** Yönetim: üye satırları ve sayıları (günlük içeriği yok). */
  const adminUserRows = async (where: Fragment, limit: number, offset: number) => {
    const rows = await sql<AdminUserRow[]>`
      select u.id, u.email, u.display_name, u.created_at, d.last_seen_at, coalesce(e.n, 0)::int as entry_count, coalesce(d.n, 0)::int as device_count
      from users u
      left join lateral (select count(*) as n, max(last_seen_at) as last_seen_at from device_keys where user_id = u.id) d on true
      left join lateral (select count(*) as n from entries where user_id = u.id and deleted_at is null) e on true
      where ${where}
      order by u.created_at desc, u.id
      limit ${limit} offset ${offset}`;
    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      displayName: r.display_name,
      createdAt: r.created_at.toISOString(),
      lastSeenAt: r.last_seen_at ? new Date(r.last_seen_at).toISOString() : null,
      entryCount: r.entry_count,
      deviceCount: r.device_count,
    }));
  };

  app.get('/admin/users', adminOnly, async (c) => {
    const num = (v: string | undefined, def: number) => {
      const n = Number.parseInt(v ?? '', 10);
      return Number.isFinite(n) ? n : def;
    };
    const limit = Math.min(100, Math.max(1, num(c.req.query('limit'), 50)));
    const offset = Math.max(0, num(c.req.query('offset'), 0));
    const q = (c.req.query('q') ?? '').trim().toLowerCase().slice(0, 100);
    const filter = (['all', 'account', 'anon', 'active'] as const).find((f) => f === c.req.query('filter')) ?? 'all' satisfies AdminUserFilter;
    const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
    const where = sql`${q ? sql`(u.email like ${like} or lower(coalesce(u.display_name, '')) like ${like} or u.id::text = ${q})` : sql`true`}
      and ${filter === 'account' ? sql`u.email is not null` : filter === 'anon' ? sql`u.email is null` : filter === 'active' ? sql`d.last_seen_at > now() - interval '7 days'` : sql`true`}`;
    const [stats] = await sql<AdminUsersResponse['stats'][]>`
      select count(*)::int as total,
             count(*) filter (where email is not null)::int as "withAccount",
             count(*) filter (where created_at > now() - interval '7 days')::int as "newLast7d",
             count(*) filter (where exists (
               select 1 from device_keys d where d.user_id = users.id and d.last_seen_at > now() - interval '7 days'))::int as "activeLast7d"
      from users`;
    const users = await adminUserRows(where, limit, offset);
    // Filtre yoksa toplam = özet (aynı anda yazılan kayıtlar iki sayıyı ayırmasın).
    const total = !q && filter === 'all' ? stats.total : (await sql<{ n: number }[]>`
      select count(*)::int as n from users u
      left join lateral (select max(last_seen_at) as last_seen_at from device_keys where user_id = u.id) d on true
      where ${where}`)[0].n;
    return c.json({ stats, users, total } satisfies AdminUsersResponse);
  });

  const uuidOk = (v: string) => z.uuid().safeParse(v).success;

  app.get('/admin/users/:id', adminOnly, async (c) => {
    const id = c.req.param('id');
    if (!uuidOk(id)) return c.json({ error: 'not_found' }, 404);
    const [user] = await adminUserRows(sql`u.id = ${id}`, 1, 0);
    if (!user) return c.json({ error: 'not_found' }, 404);
    await audit(c, 'view_user', id, user.email);
    const [devices, entries, beans] = await Promise.all([
      sql<{ created_at: Date; last_seen_at: Date }[]>`
        select created_at, last_seen_at from device_keys where user_id = ${id} order by last_seen_at desc`,
      sql<Parameters<typeof fromRow>[0][]>`
        select * from entries where user_id = ${id} and deleted_at is null order by created_at desc`,
      sql<Parameters<typeof beanFromRow>[0][]>`
        select * from beans where user_id = ${id} and deleted_at is null order by created_at desc`,
    ]);
    return c.json({
      user,
      devices: devices.map((d) => ({ createdAt: d.created_at.toISOString(), lastSeenAt: d.last_seen_at.toISOString() })),
      entries: entries.map(fromRow),
      beans: beans.map(beanFromRow),
    } satisfies AdminUserDetail);
  });

  app.get('/admin/users/:id/photos/:photoId', adminOnly, async (c) => {
    const { id, photoId: pid } = c.req.param();
    if (!uuidOk(id) || !photoId.safeParse(pid).success) return c.json({ error: 'not_found' }, 404);
    const [p] = await sql<{ mime: string; bytes: Buffer }[]>`
      select mime, bytes from photos where user_id = ${id} and id = ${pid}`;
    if (!p) return c.json({ error: 'not_found' }, 404);
    return c.body(new Uint8Array(p.bytes), 200, {
      'Content-Type': p.mime,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  /** Yönetici işlemini kalıcı kayda yazar (hedef silinse de kalır). */
  const audit = async (c: Context<Env>, action: AdminAction, targetId: string | null, targetEmail: string | null) => {
    const adminId = c.get('userId');
    const me = await accountOf(adminId);
    await sql`insert into admin_audit (admin_id, admin_email, action, target_id, target_email)
      values (${adminId}, ${me?.email ?? '?'}, ${action}, ${targetId}, ${targetEmail})`;
    log(`admin ${adminId} ${action} ${targetId ?? ''}`);
  };

  app.get('/admin/overview', adminOnly, async (c) => {
    const tz = 'Europe/Istanbul';
    const [[users], [entries], [beans], [storage], daily, topDrinks, topRecipes, topRegions] = await Promise.all([
      sql<AdminOverview['users'][]>`
        select count(*)::int as total,
               count(*) filter (where email is not null)::int as "withAccount",
               count(*) filter (where created_at > now() - interval '7 days')::int as "newLast7d",
               count(*) filter (where created_at > now() - interval '30 days')::int as "newLast30d",
               count(*) filter (where exists (select 1 from device_keys d where d.user_id = users.id and d.last_seen_at > now() - interval '7 days'))::int as "activeLast7d",
               count(*) filter (where exists (select 1 from device_keys d where d.user_id = users.id and d.last_seen_at > now() - interval '30 days'))::int as "activeLast30d"
        from users`,
      sql<AdminOverview['entries'][]>`
        select count(*)::int as total,
               count(*) filter (where created_at > (extract(epoch from now() - interval '7 days') * 1000))::int as "last7d",
               count(*) filter (where created_at > (extract(epoch from now() - interval '30 days') * 1000))::int as "last30d",
               round(avg(rating)::numeric, 2)::float as "avgRating",
               count(*) filter (where place_kind = 'home')::int as "atHome",
               count(*) filter (where place_kind = 'cafe')::int as "atCafe",
               count(*) filter (where photo_id is not null)::int as "withPhoto"
        from entries where deleted_at is null`,
      sql<{ n: number }[]>`select count(*)::int as n from beans where deleted_at is null`,
      sql<AdminOverview['storage'][]>`
        select (select count(*)::int from photos) as photos,
               (select coalesce(sum(octet_length(bytes)), 0)::float from photos) as "photoBytes",
               pg_database_size(current_database())::float as "dbBytes"`,
      sql<AdminOverview['daily']>`
        with days as (
          select generate_series((now() at time zone ${tz})::date - 29, (now() at time zone ${tz})::date, interval '1 day')::date as day
        )
        select to_char(days.day, 'YYYY-MM-DD') as day,
          (select count(*)::int from users u where (u.created_at at time zone ${tz})::date = days.day) as signups,
          (select count(*)::int from entries e where e.deleted_at is null
             and (to_timestamp(e.created_at / 1000.0) at time zone ${tz})::date = days.day) as entries
        from days order by days.day`,
      sql<{ id: string; count: number }[]>`
        select drink_id as id, count(*)::int as count from entries
        where deleted_at is null and drink_id is not null group by drink_id order by count desc, drink_id limit 8`,
      sql<{ id: string; count: number }[]>`
        select recipe_id as id, count(*)::int as count from entries
        where deleted_at is null and recipe_id is not null group by recipe_id order by count desc, recipe_id limit 8`,
      sql<{ id: string; count: number }[]>`
        select region_id as id, count(*)::int as count from entries
        where deleted_at is null and region_id is not null group by region_id order by count desc, region_id limit 8`,
    ]);
    return c.json({
      users, entries, beans: beans.n, storage,
      daily: [...daily], topDrinks: [...topDrinks], topRecipes: [...topRecipes], topRegions: [...topRegions],
    } satisfies AdminOverview);
  });

  /** Hedef üye: yoksa 404, admin ise (kendisi dahil) 409. */
  const adminTarget = async (c: Context<Env>) => {
    const id = c.req.param('id') ?? '';
    if (!uuidOk(id)) return { res: c.json({ error: 'not_found' }, 404) };
    const [u] = await sql<{ email: string | null }[]>`select email from users where id = ${id}`;
    if (!u) return { res: c.json({ error: 'not_found' }, 404) };
    if (id === c.get('userId') || isAdminEmail(u.email)) return { res: c.json({ error: 'cannot_touch_admin' }, 409) };
    return { id, email: u.email };
  };

  app.post('/admin/users/:id/signout', adminOnly, async (c) => {
    const t = await adminTarget(c);
    if ('res' in t) return t.res;
    await sql`delete from device_keys where user_id = ${t.id}`;
    await audit(c, 'signout_user', t.id, t.email);
    return c.body(null, 204);
  });

  app.delete('/admin/users/:id', adminOnly, async (c) => {
    const t = await adminTarget(c);
    if ('res' in t) return t.res;
    // users'a bağlı her şey (cihazlar, günlük, çekirdek, fotoğraf, ayar, kodlar) cascade ile gider.
    await sql`delete from users where id = ${t.id}`;
    await audit(c, 'delete_user', t.id, t.email);
    return c.body(null, 204);
  });

  app.get('/admin/audit', adminOnly, async (c) => {
    const n = Number.parseInt(c.req.query('limit') ?? '', 10);
    const limit = Math.min(200, Math.max(1, Number.isFinite(n) ? n : 50));
    const rows = await sql<{ id: string; admin_email: string; action: AdminAction; target_id: string | null; target_email: string | null; created_at: Date }[]>`
      select id, admin_email, action, target_id, target_email, created_at from admin_audit order by created_at desc, id desc limit ${limit}`;
    return c.json(rows.map((r) => ({
      id: Number(r.id), adminEmail: r.admin_email, action: r.action, targetId: r.target_id, targetEmail: r.target_email, createdAt: r.created_at.toISOString(),
    })) satisfies AdminAuditEntry[]);
  });

  app.post('/auth/password', auth, async (c) => {
    const userId = c.get('userId');
    if (!passwordLimiter.take(userId)) return tooMany(c);
    const parsed = passwordChangeSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues.map(({ path, code }) => ({ path, code })));
    const [u] = await sql<{ password_hash: string | null }[]>`select password_hash from users where id = ${userId}`;
    if (!u?.password_hash) return c.json({ error: 'no_account' }, 409);
    if (!(await verifyPassword(parsed.data.current, u.password_hash))) return c.json({ error: 'invalid_credentials' }, 403);
    const hash = await hashPassword(parsed.data.next);
    await sql`update users set password_hash = ${hash}, password_updated_at = now() where id = ${userId}`;
    return c.body(null, 204);
  });

  /** Bu cihazın anahtarını iptal eder; veri hesapta kalır. */
  app.post('/auth/logout', auth, async (c) => {
    const key = bearer(c)!;
    await sql`delete from device_keys where key_hash = ${sha256(key)}`;
    return c.body(null, 204);
  });

  app.post('/pair/code', auth, async (c) => {
    const userId = c.get('userId');
    const { code, normalized } = newPairCode();
    const expiresAt = Date.now() + PAIR_CODE_TTL_MS;
    await sql`delete from pair_codes where expires_at < now() - interval '1 day'`;
    await sql`
      insert into pair_codes (code_hash, user_id, expires_at)
      values (${sha256(normalized)}, ${userId}, ${new Date(expiresAt)})`;
    return c.json({ code, expiresAt } satisfies PairCodeResponse, 201);
  });

  app.post('/pair/claim', limit(claimLimiter), async (c) => {
    const parsed = pairClaimSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues);
    const normalized = normalizePairCode(parsed.data.code);
    if (!normalized) return json400(c, 'invalid_or_expired_code');

    // Auth opsiyonel: geçersiz/eksik anahtar = anonim claim.
    const oldKey = bearer(c);
    const oldUser = oldKey ? await userForKey(oldKey) : undefined;

    // Hesaba bağlı cihaz başka kullanıcıya katılırsa hesap silinirdi: reddet.
    if (oldUser && (await accountOf(oldUser))?.email) return c.json({ error: 'account_device' }, 409);

    const deviceKey = newDeviceKey();
    const userId = await sql.begin(async (tx) => {
      // Tek kullanım: koşullu UPDATE atomiktir, iki eşzamanlı claim'den yalnızca biri satır alır.
      const [pc] = await tx<{ user_id: string }[]>`
        update pair_codes set used_at = now()
        where code_hash = ${sha256(normalized)} and used_at is null and expires_at > now()
        returning user_id`;
      if (!pc) return null;
      const target = pc.user_id;
      if (oldUser && oldKey && oldUser !== target) {
        // Sunulan anahtar yenisiyle değişir; eski kullanıcının diğer cihazları hedefe taşınır,
        // böylece onların push'ları da birleşik veriye ulaşır. Sonra boş kalan eski kullanıcı silinir.
        await absorbUser(tx, oldUser, sha256(oldKey), target);
      }
      await tx`insert into device_keys (key_hash, user_id) values (${sha256(deviceKey)}, ${target})`;
      return target;
    });
    if (!userId) return json400(c, 'invalid_or_expired_code');
    return c.json({ userId, deviceKey } satisfies RegisterResponse, 200);
  });

  app.post('/sync', auth, bodyLimit({ maxSize: 4 * 1024 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }), async (c) => {
    const parsed = syncRequestSchema.safeParse(await readJson(c));
    if (!parsed.success) return json400(c, 'invalid_body', parsed.error.issues.slice(0, 20));
    const res: SyncResponse = await runSync(sql, c.get('userId'), parsed.data);
    return c.json(res);
  });

  const photoId = z.uuid();

  app.put(
    '/photos/:id',
    auth,
    bodyLimit({ maxSize: MAX_PHOTO_BYTES, onError: (c) => c.json({ error: 'too_large' }, 413) }),
    async (c) => {
      const id = c.req.param('id');
      if (!photoId.safeParse(id).success) return json400(c, 'invalid_id');
      const mime = (c.req.header('content-type') ?? '').split(';')[0].trim().toLowerCase();
      if (!(PHOTO_MIMES as readonly string[]).includes(mime)) return c.json({ error: 'unsupported_media_type' }, 415);
      const bytes = Buffer.from(await c.req.arrayBuffer());
      if (bytes.length === 0) return json400(c, 'empty_body');
      if (bytes.length > MAX_PHOTO_BYTES) return c.json({ error: 'too_large' }, 413);
      if (sniffMime(bytes) !== mime) return c.json({ error: 'unsupported_media_type' }, 415);
      await sql`
        insert into photos (user_id, id, mime, bytes) values (${c.get('userId')}, ${id}, ${mime}, ${bytes})
        on conflict (user_id, id) do update set mime = excluded.mime, bytes = excluded.bytes`;
      return c.body(null, 204);
    },
  );

  app.get('/photos/:id', auth, async (c) => {
    const id = c.req.param('id');
    if (!photoId.safeParse(id).success) return json400(c, 'invalid_id');
    const [p] = await sql<{ mime: string; bytes: Buffer }[]>`
      select mime, bytes from photos where user_id = ${c.get('userId')} and id = ${id}`;
    if (!p) return c.json({ error: 'not_found' }, 404);
    return c.body(new Uint8Array(p.bytes), 200, {
      'Content-Type': p.mime,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  return app;
}

/** Bildirilen Content-Type'ı dosyanın ilk baytlarıyla doğrula. */
function sniffMime(b: Buffer): string | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}
