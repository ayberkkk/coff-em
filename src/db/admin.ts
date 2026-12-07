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
