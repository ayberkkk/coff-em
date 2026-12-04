// Offline-first senkron: Dexie'deki kirli kayıtları /api/sync'e gönderir, sunucudaki
// yenilikleri cursor'dan itibaren çeker. Çakışmada son yazan kazanır (updatedAt).
import type {
  PairClaimResponse,
  PairCodeResponse,
  RegisterResponse,
  SyncBean,
  SyncEntry,
  SyncRequest,
  SyncResponse,
  SyncSetting,
} from '../../shared/sync';
import { db as defaultDb, getMeta, setMeta, type CoffemDB, type LocalBean, type LocalEntry } from './db';

export interface SyncDeps {
  db?: CoffemDB;
  fetch?: typeof fetch;
  /** Varsayılan: aynı origin altında /api */
  baseUrl?: string;
}

export interface SyncResult {
  pushed: number;
  pulled: number;
  photosUploaded: number;
  cursor: number;
}

export const META_KEY = 'deviceKey';
export const META_USER = 'userId';
export const META_CURSOR = 'syncCursor';
const PUSH_BATCH = 200;

export class SyncError extends Error {
  /** Sunucunun { error } kodu (örn. 'invalid_credentials'), varsa */
  constructor(message: string, readonly status?: number, readonly code?: string) {
    super(message);
  }
}

export function resolve(deps: SyncDeps) {
  return {
    d: deps.db ?? defaultDb,
    f: deps.fetch ?? ((...a: Parameters<typeof fetch>) => fetch(...a)),
    base: deps.baseUrl ?? '/api',
  };
}

export async function call<T>(deps: SyncDeps, path: string, init: RequestInit & { key?: string } = {}): Promise<T> {
  const { f, base } = resolve(deps);
  const headers = new Headers(init.headers);
  if (init.key) headers.set('Authorization', `Bearer ${init.key}`);
  if (init.body && typeof init.body === 'string') headers.set('Content-Type', 'application/json');
  const res = await f(base + path, { ...init, headers });
  if (!res.ok) {
    let code: string | undefined;
    try {
      code = ((await res.json()) as { error?: unknown }).error as string | undefined;
    } catch {
      // gövde JSON değil
    }
    throw new SyncError(`${path} → ${res.status}`, res.status, typeof code === 'string' ? code : undefined);
  }
  if (res.status === 204) return undefined as T;
  const type = res.headers.get('Content-Type') ?? '';
  return (type.includes('json') ? res.json() : res.blob()) as Promise<T>;
}

/** Cihaz anahtarını döndürür; yoksa anonim kayıt olur. */
export async function ensureIdentity(deps: SyncDeps = {}): Promise<string> {
  const { d } = resolve(deps);
  const existing = await getMeta<string>(META_KEY, d);
  if (existing) return existing;
  const r = await call<RegisterResponse>(deps, '/auth/register', { method: 'POST' });
  await setMeta(META_KEY, r.deviceKey, d);
  await setMeta(META_USER, r.userId, d);
  return r.deviceKey;
}

export async function hasIdentity(deps: SyncDeps = {}) {
  return Boolean(await getMeta<string>(META_KEY, resolve(deps).d));
}

/** Bu cihazın verisini başka cihaza bağlamak için kısa ömürlü kod üretir. */
export async function createPairCode(deps: SyncDeps = {}): Promise<PairCodeResponse> {
  const key = await ensureIdentity(deps);
  return call<PairCodeResponse>(deps, '/pair/code', { method: 'POST', key });
}

/**
 * Başka cihazdan alınan kodla bu cihazı o kullanıcıya bağlar. Bu cihazdaki yerel kayıtlar
 * korunur ve kirli işaretlenir, yani yeni hesaba da gönderilir (iki taraf birleşir).
 */
export async function claimPairCode(code: string, deps: SyncDeps = {}): Promise<SyncResult> {
  const { d } = resolve(deps);
  const oldKey = await getMeta<string>(META_KEY, d);
  const r = await call<PairClaimResponse>(deps, '/pair/claim', {
    method: 'POST',
    key: oldKey, // sunucu eski anonim hesabın verisini hedefe taşır
    body: JSON.stringify({ code: code.trim().toUpperCase() }),
  });
  await adoptIdentity(r, deps);
  return syncNow(deps);
}

/**
 * Sunucunun verdiği yeni kimliği (eşleştirme ya da hesaba giriş) bu cihaza yazar: cursor sıfırlanır,
 * tüm yerel kayıtlar kirli işaretlenir (sonraki senkronda hesaba gönderilir, birleşir).
 * Önbellekteki hesap bilgisi silinir; useAccount yeniden sorar.
 */
export async function adoptIdentity(r: RegisterResponse, deps: SyncDeps = {}) {
  const { d } = resolve(deps);
  await d.transaction('rw', [d.meta, d.entries, d.beans, d.settings, d.photos], async () => {
    await setMeta(META_KEY, r.deviceKey, d);
    await setMeta(META_USER, r.userId, d);
    await setMeta(META_CURSOR, 0, d);
    await d.meta.delete('account');
    await d.entries.toCollection().modify({ dirty: 1 });
    await d.beans.toCollection().modify({ dirty: 1 });
    await d.settings.toCollection().modify({ dirty: 1 });
    await d.photos.toCollection().modify({ uploaded: 0 });
  });
}

function toWire(e: LocalEntry): SyncEntry {
  const { dirty: _d, ...rest } = e;
  return rest;
}

function beanToWire(b: LocalBean): SyncBean {
  const { dirty: _d, ...rest } = b;
  return rest;
}

/** Tek senkron turu: push (parça parça) + pull + fotoğraf yükleme. */
export async function syncNow(deps: SyncDeps = {}): Promise<SyncResult> {
  const { d } = resolve(deps);
  const key = await ensureIdentity(deps);
  let cursor = (await getMeta<number>(META_CURSOR, d)) ?? 0;
  let pushed = 0;
  let pulled = 0;

  const dirtyEntries = await d.entries.where('dirty').equals(1).toArray();
  const dirtySettings = await d.settings.where('dirty').equals(1).toArray();
  const dirtyBeans = await d.beans.where('dirty').equals(1).toArray();

  // En az bir tur (pull için), push varsa parça parça (entries ve beans aynı turlarda).
  let i = 0;
  do {
    const batch = dirtyEntries.slice(i, i + PUSH_BATCH);
    const beanBatch = dirtyBeans.slice(i, i + PUSH_BATCH);
    const settings: SyncSetting[] =
      i === 0 ? dirtySettings.map(({ key: k, value, updatedAt }) => ({ key: k, value, updatedAt })) : [];
    const req: SyncRequest = { since: cursor, entries: batch.map(toWire), settings, beans: beanBatch.map(beanToWire) };
    const res = await call<SyncResponse>(deps, '/sync', { method: 'POST', key, body: JSON.stringify(req) });

    await d.transaction('rw', [d.entries, d.beans, d.settings, d.meta], async () => {
      // Gönderilenleri temizle — ama senkron sırasında tekrar düzenlenmişse kirli kalsın.
      for (const sent of batch) {
        const cur = await d.entries.get(sent.id);
        if (cur && cur.updatedAt === sent.updatedAt) await d.entries.update(sent.id, { dirty: 0 });
      }
      for (const sent of beanBatch) {
        const cur = await d.beans.get(sent.id);
        if (cur && cur.updatedAt === sent.updatedAt) await d.beans.update(sent.id, { dirty: 0 });
      }
      for (const s of settings) {
        const cur = await d.settings.get(s.key);
        if (cur && cur.updatedAt === s.updatedAt) await d.settings.update(s.key, { dirty: 0 });
      }
      // Sunucudan gelenleri uygula (LWW: yerelde daha yeni ve gönderilmemiş değişiklik varsa koru).
      for (const se of res.entries) {
        const cur = await d.entries.get(se.id);
        if (cur && cur.dirty && cur.updatedAt > se.updatedAt) continue;
        await d.entries.put({ ...se, dirty: 0 });
      }
      // Eski sunucu beans döndürmeyebilir.
      for (const sb of res.beans ?? []) {
        const cur = await d.beans.get(sb.id);
        if (cur && cur.dirty && cur.updatedAt > sb.updatedAt) continue;
        await d.beans.put({ ...sb, dirty: 0 });
      }
      for (const ss of res.settings) {
        const cur = await d.settings.get(ss.key);
        if (cur && cur.dirty && cur.updatedAt > ss.updatedAt) continue;
        await d.settings.put({ ...ss, dirty: 0 });
      }
      await setMeta(META_CURSOR, res.cursor, d);
    });

    pushed += batch.length + beanBatch.length;
    pulled += res.entries.length + (res.beans?.length ?? 0);
    cursor = res.cursor;
    i += PUSH_BATCH;
  } while (i < Math.max(dirtyEntries.length, dirtyBeans.length));

  const photosUploaded = await uploadPendingPhotos(deps, key);
  await setMeta('lastSyncAt', Date.now(), d);
  return { pushed, pulled, photosUploaded, cursor };
}

async function uploadPendingPhotos(deps: SyncDeps, key: string): Promise<number> {
  const { d } = resolve(deps);
  const pending = await d.photos.where('uploaded').equals(0).toArray();
  let n = 0;
  for (const p of pending) {
    await call<void>(deps, `/photos/${p.id}`, {
      method: 'PUT',
      key,
      body: p.blob,
      headers: { 'Content-Type': p.blob.type || 'image/jpeg' },
    });
    await d.photos.update(p.id, { uploaded: 1 });
    n++;
  }
  return n;
}

/** Fotoğraf yerelde yoksa sunucudan indirir ve önbelleğe alır. */
export async function getPhoto(id: string, deps: SyncDeps = {}): Promise<Blob | undefined> {
  const { d } = resolve(deps);
  const local = await d.photos.get(id);
  if (local) return local.blob;
  const key = await getMeta<string>(META_KEY, d);
  if (!key) return undefined;
  try {
    const blob = await call<Blob>(deps, `/photos/${id}`, { key });
    await d.photos.put({ id, blob, createdAt: Date.now(), uploaded: 1 });
    return blob;
  } catch {
    return undefined;
  }
}

/**
 * Arka plan senkronu: açılışta, internet gelince, sekme görünür olunca, yerel yazmadan
 * kısa süre sonra ve periyodik olarak. Hata olursa sessizce bir sonraki fırsatı bekler.
 */
export function startBackgroundSync(opts: { intervalMs?: number; debounceMs?: number } & SyncDeps = {}) {
  const { intervalMs = 5 * 60_000, debounceMs = 2_000, ...deps } = opts;
  let running: Promise<unknown> | null = null;
  let again = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const run = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (running) {
      again = true;
      return;
    }
    running = syncNow(deps).catch((e) => console.warn('[coffem] senkron başarısız', e));
    await running;
    running = null;
    if (again) {
      again = false;
      void run();
    }
  };
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(run, debounceMs);
  };
  const onVisible = () => document.visibilityState === 'visible' && void run();

  window.addEventListener('online', run);
  document.addEventListener('visibilitychange', onVisible);
  const iv = setInterval(run, intervalMs);
  void run();

  return {
    /** Yerel yazmadan sonra çağır. */
    schedule: soon,
    stop() {
      window.removeEventListener('online', run);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(iv);
      clearTimeout(timer);
    },
  };
}
