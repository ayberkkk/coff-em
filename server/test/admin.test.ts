import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AccountInfo, AdminAuditEntry, AdminOverview, AdminUserDetail, AdminUsersResponse } from '../../shared/sync';
import { parseAdminEmails } from '../src/app';
import { bean, entry, makeApp } from './helpers';
import { testSql } from './env';

const sql = testSql();
const adminEmail = `admin+${randomUUID().slice(0, 8)}@example.com`;
const t = makeApp(sql, { adminEmails: parseAdminEmails(` ${adminEmail.toUpperCase()} , `) });
afterAll(() => sql.end());

const PW = 'kahve-çekirdeği-42';

async function withAccount(email: string) {
  const r = await t.register();
  const res = await t.req('/auth/signup', { method: 'POST', key: r.deviceKey, json: { email, password: PW } });
  if (res.status !== 201) throw new Error(`signup ${res.status}`);
  return r;
}

const listUsers = (key: string | undefined, query = '') => t.req(`/admin/users${query}`, { key });

let admin: { userId: string; deviceKey: string };
beforeAll(async () => {
  admin = await withAccount(adminEmail);
});

describe('parseAdminEmails', () => {
  it('trims, lowercases and drops empties', () => {
    expect(parseAdminEmails(undefined)).toEqual([]);
    expect(parseAdminEmails('')).toEqual([]);
    expect(parseAdminEmails(' A@B.com ,,c@d.com')).toEqual(['a@b.com', 'c@d.com']);
  });
});

describe('admin access', () => {
  it('hides the endpoint (404) from anonymous, non-admin accounts and missing keys', async () => {
    const anon = await t.register();
    const other = await withAccount(`user+${randomUUID().slice(0, 8)}@example.com`);
    for (const key of [anon.deviceKey, other.deviceKey, undefined]) {
      const res = await listUsers(key);
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'not_found' });
    }
  });

  it('/auth/me reports isAdmin', async () => {
    const other = await t.register();
    const me = async (key: string) => ((await (await t.req('/auth/me', { key })).json()) as AccountInfo).isAdmin;
    expect(await me(admin.deviceKey)).toBe(true);
    expect(await me(other.deviceKey)).toBe(false);
  });
});

describe('GET /admin/users', () => {
  it('lists users with counts but no journal content', async () => {
    const u = await t.register();
    const keep = entry({ note: 'gizli-not-123' });
    const gone = entry();
    await t.sync(u.deviceKey, { entries: [keep, gone] });
    await t.sync(u.deviceKey, { entries: [{ ...gone, updatedAt: gone.updatedAt + 1, deletedAt: gone.updatedAt + 1 }] });

    const res = await listUsers(admin.deviceKey, '?limit=100');
    expect(res.status).toBe(200);
    const body = (await res.json()) as AdminUsersResponse;
    const row = body.users.find((x) => x.id === u.userId);
    expect(row).toMatchObject({ email: null, displayName: null, entryCount: 1, deviceCount: 1 });
    expect(typeof row!.lastSeenAt).toBe('string');
    expect(typeof row!.createdAt).toBe('string');
    expect(JSON.stringify(body)).not.toContain('gizli-not-123');
    expect(body.stats.total).toBeGreaterThanOrEqual(2);
    expect(body.stats.withAccount).toBeGreaterThanOrEqual(1);
    expect(body.stats.newLast7d).toBeGreaterThanOrEqual(2);
    expect(body.stats.activeLast7d).toBeGreaterThanOrEqual(1);
    expect(body.total).toBe(body.stats.total);
    expect(body.users.find((x) => x.id === admin.userId)?.email).toBe(adminEmail);
  });

  it('shows users with no devices left', async () => {
    const u = await t.register();
    await sql`delete from device_keys where user_id = ${u.userId}`;
    const body = (await (await listUsers(admin.deviceKey, '?limit=100')).json()) as AdminUsersResponse;
    expect(body.users.find((x) => x.id === u.userId)).toMatchObject({ lastSeenAt: null, deviceCount: 0, entryCount: 0 });
  });

  it('clamps paging and sorts newest first', async () => {
    const big = (await (await listUsers(admin.deviceKey, '?limit=99999')).json()) as AdminUsersResponse;
    expect(big.users.length).toBeLessThanOrEqual(100);
    expect((await listUsers(admin.deviceKey, '?limit=abc&offset=-1')).status).toBe(200);
    const one = (await (await listUsers(admin.deviceKey, '?limit=1')).json()) as AdminUsersResponse;
    expect(one.users).toHaveLength(1);
    const two = (await (await listUsers(admin.deviceKey, '?limit=2')).json()) as AdminUsersResponse;
    expect(Date.parse(two.users[0].createdAt)).toBeGreaterThanOrEqual(Date.parse(two.users[1].createdAt));
    // Diğer test dosyaları paralel kullanıcı ekler (hep en üste): önce ofsetli sayfa, sonra tam liste.
    const next = (await (await listUsers(admin.deviceKey, '?limit=1&offset=1')).json()) as AdminUsersResponse;
    const all = (await (await listUsers(admin.deviceKey, '?limit=100')).json()) as AdminUsersResponse;
    expect(all.users.slice(1, 10).map((x) => x.id)).toContain(next.users[0].id);
  });
});

const jpeg = () => {
  const b = Buffer.alloc(256, 7);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return b;
};

describe('GET /admin/users/:id', () => {
  it('returns account, devices, live entries and beans', async () => {
    const u = await withAccount(`detay+${randomUUID().slice(0, 8)}@example.com`);
    const keep = entry({ note: 'sabah notu', place: { kind: 'cafe', name: 'Kronotrop' } });
    const gone = entry({ name: 'silinen' });
    const b = bean();
    await t.sync(u.deviceKey, { entries: [keep, gone], beans: [b] });
    await t.sync(u.deviceKey, { entries: [{ ...gone, updatedAt: gone.updatedAt + 1, deletedAt: gone.updatedAt + 1 }] });

    const res = await t.req(`/admin/users/${u.userId}`, { key: admin.deviceKey });
    expect(res.status).toBe(200);
    const d = (await res.json()) as AdminUserDetail;
    expect(d.user).toMatchObject({ id: u.userId, entryCount: 1, deviceCount: 1 });
    expect(d.devices).toHaveLength(1);
    expect(typeof d.devices[0].lastSeenAt).toBe('string');
    expect(d.entries.map((e) => e.id)).toEqual([keep.id]);
    expect(d.entries[0]).toMatchObject({ note: 'sabah notu', place: { kind: 'cafe', name: 'Kronotrop' } });
    expect(d.beans.map((x) => x.id)).toEqual([b.id]);
  });

  it('is 404 for non-admins, unknown ids and malformed ids', async () => {
    const u = await t.register();
    expect((await t.req(`/admin/users/${u.userId}`, { key: u.deviceKey })).status).toBe(404);
    expect((await t.req(`/admin/users/${u.userId}`)).status).toBe(404);
    expect((await t.req(`/admin/users/${randomUUID()}`, { key: admin.deviceKey })).status).toBe(404);
    expect((await t.req('/admin/users/not-a-uuid', { key: admin.deviceKey })).status).toBe(404);
  });
});

describe('GET /admin/users/:id/photos/:photoId', () => {
  it('serves the member\'s photo to admins only, scoped to that member', async () => {
    const u = await t.register();
    const other = await t.register();
    const id = randomUUID();
    const body = jpeg();
    const put = await t.req(`/photos/${id}`, { method: 'PUT', key: u.deviceKey, headers: { 'Content-Type': 'image/jpeg' }, body });
    expect(put.status).toBe(204);

    const ok = await t.req(`/admin/users/${u.userId}/photos/${id}`, { key: admin.deviceKey });
    expect(ok.status).toBe(200);
    expect(ok.headers.get('content-type')).toBe('image/jpeg');
    expect(Buffer.from(await ok.arrayBuffer()).equals(body)).toBe(true);

    expect((await t.req(`/admin/users/${other.userId}/photos/${id}`, { key: admin.deviceKey })).status).toBe(404);
    expect((await t.req(`/admin/users/${u.userId}/photos/${id}`, { key: other.deviceKey })).status).toBe(404);
    expect((await t.req(`/admin/users/${u.userId}/photos/bad`, { key: admin.deviceKey })).status).toBe(404);
  });
});

describe('GET /admin/users search & filter', () => {
  it('finds by email fragment, name and id; filters account/anon', async () => {
    const tag = randomUUID().slice(0, 8);
    const acc = await withAccount(`ara-${tag}@example.com`);
    const anon = await t.register();
    const get = async (q: string) => (await (await listUsers(admin.deviceKey, q)).json()) as AdminUsersResponse;

    const byEmail = await get(`?q=ARA-${tag}`);
    expect(byEmail.users.map((u) => u.id)).toEqual([acc.userId]);
    expect(byEmail.total).toBe(1);
    expect((await get(`?q=${anon.userId}`)).users.map((u) => u.id)).toEqual([anon.userId]);
    // LIKE joker karakterleri düz metin sayılır
    expect((await get('?q=%25%25%25_')).total).toBe(0);

    const accounts = await get('?filter=account&limit=100');
    expect(accounts.users.every((u) => u.email !== null)).toBe(true);
    const anons = await get('?filter=anon&limit=100');
    expect(anons.users.every((u) => u.email === null)).toBe(true);
    expect(anons.users.some((u) => u.id === anon.userId)).toBe(true);
    expect((await get('?filter=active&limit=100')).users.some((u) => u.id === anon.userId)).toBe(true);
  });
});

describe('GET /admin/overview', () => {
  it('summarises users, entries, storage and 30 daily buckets', async () => {
    const u = await t.register();
    await t.sync(u.deviceKey, { entries: [entry({ drinkId: 'v60', regionId: 'etiyopya', rating: 4 })] });
    const res = await t.req('/admin/overview', { key: admin.deviceKey });
    expect(res.status).toBe(200);
    const o = (await res.json()) as AdminOverview;
    expect(o.users.total).toBeGreaterThanOrEqual(2);
    expect(o.entries.total).toBeGreaterThanOrEqual(1);
    expect(o.daily).toHaveLength(30);
    expect(o.daily.at(-1)!.signups).toBeGreaterThanOrEqual(1);
    expect(o.daily.at(-1)!.entries).toBeGreaterThanOrEqual(1);
    expect(o.topDrinks.some((d) => d.id === 'v60')).toBe(true);
    expect(o.topRegions.some((d) => d.id === 'etiyopya')).toBe(true);
    expect(o.storage.dbBytes).toBeGreaterThan(0);
    expect((await t.req('/admin/overview', { key: u.deviceKey })).status).toBe(404);
  });
});

describe('admin actions', () => {
  it('signs a member out of every device and records it', async () => {
    const u = await withAccount(`cikis+${randomUUID().slice(0, 8)}@example.com`);
    const res = await t.req(`/admin/users/${u.userId}/signout`, { method: 'POST', key: admin.deviceKey });
    expect(res.status).toBe(204);
    expect((await t.req('/auth/me', { key: u.deviceKey })).status).toBe(401);
    const log = (await (await t.req('/admin/audit', { key: admin.deviceKey })).json()) as AdminAuditEntry[];
    expect(log.find((a) => a.targetId === u.userId)).toMatchObject({ action: 'signout_user', adminEmail });
  });

  it('deletes a member with all data; audit keeps the email', async () => {
    const email = `sil+${randomUUID().slice(0, 8)}@example.com`;
    const u = await withAccount(email);
    await t.sync(u.deviceKey, { entries: [entry()] });
    const res = await t.req(`/admin/users/${u.userId}`, { method: 'DELETE', key: admin.deviceKey });
    expect(res.status).toBe(204);
    expect((await sql`select 1 from users where id = ${u.userId}`).length).toBe(0);
    expect((await sql`select 1 from entries where user_id = ${u.userId}`).length).toBe(0);
    expect((await t.req(`/admin/users/${u.userId}`, { key: admin.deviceKey })).status).toBe(404);
    const log = (await (await t.req('/admin/audit?limit=200', { key: admin.deviceKey })).json()) as AdminAuditEntry[];
    expect(log.find((a) => a.targetId === u.userId && a.action === 'delete_user')?.targetEmail).toBe(email);
  });

  it('refuses to touch admins (including self) and hides actions from non-admins', async () => {
    expect((await t.req(`/admin/users/${admin.userId}`, { method: 'DELETE', key: admin.deviceKey })).status).toBe(409);
    expect((await t.req(`/admin/users/${admin.userId}/signout`, { method: 'POST', key: admin.deviceKey })).status).toBe(409);
    const u = await t.register();
    const v = await t.register();
    expect((await t.req(`/admin/users/${v.userId}`, { method: 'DELETE', key: u.deviceKey })).status).toBe(404);
    expect((await t.req('/admin/audit', { key: u.deviceKey })).status).toBe(404);
    expect((await t.req(`/admin/users/${randomUUID()}`, { method: 'DELETE', key: admin.deviceKey })).status).toBe(404);
    expect((await sql`select 1 from users where id = ${v.userId}`).length).toBe(1);
  });

  it('records member views', async () => {
    const u = await t.register();
    await t.req(`/admin/users/${u.userId}`, { key: admin.deviceKey });
    const log = (await (await t.req('/admin/audit', { key: admin.deviceKey })).json()) as AdminAuditEntry[];
    expect(log.some((a) => a.targetId === u.userId && a.action === 'view_user')).toBe(true);
  });
});
