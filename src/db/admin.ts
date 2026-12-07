// Süper admin: üye listesi (salt okunur). Sunucu admin olmayan herkese 404 döner.
import type { AdminUsersResponse } from '../../shared/sync';
import { getMeta } from './db';
import { call, META_KEY, resolve, SyncError, type SyncDeps } from './sync';

export async function fetchAdminUsers(opts: { offset?: number; limit?: number } & SyncDeps = {}): Promise<AdminUsersResponse> {
  const { offset = 0, limit = 50, ...deps } = opts;
  const key = await getMeta<string>(META_KEY, resolve(deps).d);
  if (!key) throw new SyncError('no key', 401, 'unauthorized');
  return call<AdminUsersResponse>(deps, `/admin/users?offset=${offset}&limit=${limit}`, { key });
}

/**
 * "Daha fazla" sayfasını eklerken tekrarları atar: liste en yeniden eskiye ofsetle gelir,
 * arada kayıt olan yeni kullanıcılar sonraki sayfayı kaydırıp aynı satırları geri getirebilir.
 */
export function mergeAdminPages(prev: AdminUsersResponse, next: AdminUsersResponse): AdminUsersResponse {
  const seen = new Set(prev.users.map((u) => u.id));
  return { ...next, users: [...prev.users, ...next.users.filter((u) => !seen.has(u.id))] };
}
