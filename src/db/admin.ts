// Süper admin: üye listesi (salt okunur). Sunucu admin olmayan herkese 404 döner.
import type { AdminAuditEntry, AdminOverview, AdminUserDetail, AdminUserFilter, AdminUsersResponse } from '../../shared/sync';
import { getMeta } from './db';
import { call, META_KEY, resolve, SyncError, type SyncDeps } from './sync';

async function deviceKey(deps: SyncDeps): Promise<string> {
  const key = await getMeta<string>(META_KEY, resolve(deps).d);
  if (!key) throw new SyncError('no key', 401, 'unauthorized');
  return key;
}

export async function fetchAdminUsers(opts: { offset?: number; limit?: number; q?: string; filter?: AdminUserFilter } & SyncDeps = {}): Promise<AdminUsersResponse> {
  const { offset = 0, limit = 50, q, filter, ...deps } = opts;
  const extra = `${q?.trim() ? `&q=${encodeURIComponent(q.trim())}` : ''}${filter && filter !== 'all' ? `&filter=${filter}` : ''}`;
  return call<AdminUsersResponse>(deps, `/admin/users?offset=${offset}&limit=${limit}${extra}`, { key: await deviceKey(deps) });
}

/** Büyüme, kullanım ve depolama özeti. */
export async function fetchAdminOverview(deps: SyncDeps = {}): Promise<AdminOverview> {
  return call<AdminOverview>(deps, '/admin/overview', { key: await deviceKey(deps) });
}

/** Yönetici işlem kaydı (en yeni önce). */
export async function fetchAdminAudit(limit = 50, deps: SyncDeps = {}): Promise<AdminAuditEntry[]> {
  return call<AdminAuditEntry[]>(deps, `/admin/audit?limit=${limit}`, { key: await deviceKey(deps) });
}

/** Üyeyi tüm cihazlardan çıkarır (verisi kalır). */
export async function adminSignOutUser(userId: string, deps: SyncDeps = {}): Promise<void> {
  await call<void>(deps, `/admin/users/${encodeURIComponent(userId)}/signout`, { method: 'POST', key: await deviceKey(deps) });
}

/** Üyeyi ve bütün verisini kalıcı olarak siler. */
export async function adminDeleteUser(userId: string, deps: SyncDeps = {}): Promise<void> {
  await call<void>(deps, `/admin/users/${encodeURIComponent(userId)}`, { method: 'DELETE', key: await deviceKey(deps) });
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
