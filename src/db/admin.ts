// Süper admin: üye listesi (salt okunur). Sunucu admin olmayan herkese 404 döner.
import type { AdminUserDetail, AdminUsersResponse } from '../../shared/sync';
import { getMeta } from './db';
import { call, META_KEY, resolve, SyncError, type SyncDeps } from './sync';

async function deviceKey(deps: SyncDeps): Promise<string> {
  const key = await getMeta<string>(META_KEY, resolve(deps).d);
  if (!key) throw new SyncError('no key', 401, 'unauthorized');
  return key;
}

export async function fetchAdminUsers(opts: { offset?: number; limit?: number } & SyncDeps = {}): Promise<AdminUsersResponse> {
  const { offset = 0, limit = 50, ...deps } = opts;
  return call<AdminUsersResponse>(deps, `/admin/users?offset=${offset}&limit=${limit}`, { key: await deviceKey(deps) });
}

/** Üyenin hesabı, cihazları, günlük kayıtları ve çekirdekleri. */
export async function fetchAdminUser(userId: string, deps: SyncDeps = {}): Promise<AdminUserDetail> {
  return call<AdminUserDetail>(deps, `/admin/users/${encodeURIComponent(userId)}`, { key: await deviceKey(deps) });
}

/** Üyenin bir günlük fotoğrafı (yetki başlığı gerektiği için <img src> yerine blob). */
export async function fetchAdminPhoto(userId: string, photoId: string, deps: SyncDeps = {}): Promise<Blob> {
  return call<Blob>(deps, `/admin/users/${encodeURIComponent(userId)}/photos/${encodeURIComponent(photoId)}`, { key: await deviceKey(deps) });
}

/**
 * "Daha fazla" sayfasını eklerken tekrarları atar: liste en yeniden eskiye ofsetle gelir,
 * arada kayıt olan yeni kullanıcılar sonraki sayfayı kaydırıp aynı satırları geri getirebilir.
 */
export function mergeAdminPages(prev: AdminUsersResponse, next: AdminUsersResponse): AdminUsersResponse {
  const seen = new Set(prev.users.map((u) => u.id));
  return { ...next, users: [...prev.users, ...next.users.filter((u) => !seen.has(u.id))] };
}
