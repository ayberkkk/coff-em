import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { AdminUsersResponse } from '../../shared/sync';
import { CoffemDB, setMeta } from './db';
import { adminDeleteUser, adminSignOutUser, fetchAdminAudit, fetchAdminOverview, fetchAdminPhoto, fetchAdminUser, fetchAdminUsers, mergeAdminPages } from './admin';
import { META_KEY, SyncError } from './sync';

const newDb = async () => {
  const d = new CoffemDB('admin-' + Math.random());
  await d.open();
  return d;
};

const sample: AdminUsersResponse = {
  stats: { total: 1, withAccount: 0, newLast7d: 1, activeLast7d: 1 },
  users: [{ id: 'u1', email: null, displayName: null, createdAt: '2026-12-01T00:00:00.000Z', lastSeenAt: null, entryCount: 0, deviceCount: 0 }],
  total: 1,
};

describe('fetchAdminUsers', () => {
  it('sends the device key and paging, returns the response', async () => {
    const db = await newDb();
    await setMeta(META_KEY, 'k'.repeat(32), db);
    let seen: { url: string; auth: string | null } | undefined;
    const fetch = (async (url: string, init: RequestInit) => {
      seen = { url, auth: new Headers(init.headers).get('Authorization') };
      return new Response(JSON.stringify(sample), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof globalThis.fetch;

    const r = await fetchAdminUsers({ offset: 50, limit: 50, db, fetch, baseUrl: '/api' });
    expect(r).toEqual(sample);
    expect(seen!.url).toBe('/api/admin/users?offset=50&limit=50');
    expect(seen!.auth).toBe(`Bearer ${'k'.repeat(32)}`);
  });

  it('throws 401 without a device key', async () => {
    const db = await newDb();
    const err = await fetchAdminUsers({ db, fetch: (async () => new Response()) as typeof globalThis.fetch }).catch((e) => e);
    expect(err).toBeInstanceOf(SyncError);
    expect((err as SyncError).status).toBe(401);
  });
});

describe('mergeAdminPages', () => {
  it('drops rows already shown when new sign-ups shift the next page', () => {
    const u = (id: string) => ({ ...sample.users[0], id });
    const prev = { ...sample, users: [u('a'), u('b')], total: 4 };
    const next = { ...sample, users: [u('b'), u('c')], total: 5 };
    const merged = mergeAdminPages(prev, next);
    expect(merged.users.map((x) => x.id)).toEqual(['a', 'b', 'c']);
    expect(merged.total).toBe(5);
  });
});

describe('üye detayı', () => {
  const keyed = async () => {
    const db = await newDb();
    await setMeta(META_KEY, 'k'.repeat(32), db);
    return db;
  };

  it('fetchAdminUser calls the member endpoint with the key', async () => {
    const db = await keyed();
    let url = '';
    const fetch = (async (u: string, init: RequestInit) => {
      url = u;
      expect(new Headers(init.headers).get('Authorization')).toBe(`Bearer ${'k'.repeat(32)}`);
      return new Response(JSON.stringify({ user: sample.users[0], devices: [], entries: [], beans: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof globalThis.fetch;
    const d = await fetchAdminUser('u1', { db, fetch, baseUrl: '/api' });
    expect(url).toBe('/api/admin/users/u1');
    expect(d.user.id).toBe('u1');
  });

  it('fetchAdminPhoto returns the image blob', async () => {
    const db = await keyed();
    let url = '';
    const fetch = (async (u: string) => {
      url = u;
      return new Response(new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }), { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
    }) as typeof globalThis.fetch;
    const b = await fetchAdminPhoto('u1', 'p1', { db, fetch, baseUrl: '/api' });
    expect(url).toBe('/api/admin/users/u1/photos/p1');
    expect(b.size).toBe(3);
  });
});

describe('admin client: search, overview, actions', () => {
  const capture = async () => {
    const db = await newDb();
    await setMeta(META_KEY, 'k'.repeat(32), db);
    const seen: { url: string; method: string }[] = [];
    const fetch = (async (url: string, init: RequestInit) => {
      seen.push({ url, method: init.method ?? 'GET' });
      return url.includes('/signout') || init.method === 'DELETE'
        ? new Response(null, { status: 204 })
        : new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
    }) as typeof globalThis.fetch;
    return { deps: { db, fetch, baseUrl: '/api' }, seen };
  };

  it('adds q and filter only when set', async () => {
    const { deps, seen } = await capture();
    await fetchAdminUsers({ ...deps, q: '  ali veli ', filter: 'account' });
    await fetchAdminUsers({ ...deps, q: '  ', filter: 'all' });
    expect(seen.map((s) => s.url)).toEqual([
      '/api/admin/users?offset=0&limit=50&q=ali%20veli&filter=account',
      '/api/admin/users?offset=0&limit=50',
    ]);
  });

  it('calls overview, audit, signout and delete with the right method', async () => {
    const { deps, seen } = await capture();
    await fetchAdminOverview(deps);
    await fetchAdminAudit(20, deps);
    await adminSignOutUser('u/1', deps);
    await adminDeleteUser('u1', deps);
    expect(seen).toEqual([
      { url: '/api/admin/overview', method: 'GET' },
      { url: '/api/admin/audit?limit=20', method: 'GET' },
      { url: '/api/admin/users/u%2F1/signout', method: 'POST' },
      { url: '/api/admin/users/u1', method: 'DELETE' },
    ]);
  });
});
