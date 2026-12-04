import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getConnInfo } from '@hono/node-server/conninfo';
import { z } from 'zod';
import type { PairCodeResponse, RegisterResponse, SyncResponse } from '../../shared/sync';
import type { Sql } from './db';
import { mergeUsers } from './pair';
import { RateLimiter, type BucketOptions } from './rate-limit';
import { pairClaimSchema, syncRequestSchema } from './schemas';
import { newDeviceKey, newPairCode, normalizePairCode, sha256 } from './secrets';
import { runSync } from './sync';

export const PAIR_CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface AppOptions {
  sql: Sql;
  /** true ise istemci IP'si nginx'in koyduğu X-Real-IP'den okunur. */
  trustProxy?: boolean;
  rateLimits?: { register?: BucketOptions; claim?: BucketOptions };
  log?: (msg: string) => void;
}

type Env = { Variables: { userId: string } };

const json400 = (c: Context, error: string, issues?: unknown) => c.json({ error, issues }, 400);

export function createApp({ sql, trustProxy = false, rateLimits = {}, log = console.log }: AppOptions) {
  // Varsayılanlar: IP başına kayıt 10 patlama + saatte ~10; claim 10 patlama + dakikada 2.
  const registerLimiter = new RateLimiter(rateLimits.register ?? { capacity: 10, refillPerSec: 10 / 3600 });
  const claimLimiter = new RateLimiter(rateLimits.claim ?? { capacity: 10, refillPerSec: 2 / 60 });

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
        await mergeUsers(tx, oldUser, target);
        // Sunulan anahtar yenisiyle değişir; eski kullanıcının diğer cihazları hedefe taşınır,
        // böylece onların push'ları da birleşik veriye ulaşır. Sonra boş kalan eski kullanıcı silinir.
        await tx`delete from device_keys where key_hash = ${sha256(oldKey)}`;
        await tx`update device_keys set user_id = ${target} where user_id = ${oldUser}`;
        await tx`delete from users where id = ${oldUser}`;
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
