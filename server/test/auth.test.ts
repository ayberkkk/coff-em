import { afterAll, describe, expect, it } from 'vitest';
import { makeApp } from './helpers';
import { testSql } from './env';
import { sha256 } from '../src/secrets';

const sql = testSql();
const t = makeApp(sql);
afterAll(() => sql.end());

describe('auth', () => {
  it('health is public', async () => {
    const res = await t.req('/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('register returns a ≥32-byte base64url key and stores only its hash', async () => {
    const { userId, deviceKey } = await t.register();
    expect(deviceKey).toMatch(/^[A-Za-z0-9_-]{43,}$/);
    expect(Buffer.from(deviceKey, 'base64url').length).toBeGreaterThanOrEqual(32);
    const rows = await sql`select key_hash from device_keys where user_id = ${userId}`;
    expect(rows).toHaveLength(1);
    expect(Buffer.from(rows[0].key_hash).equals(sha256(deviceKey))).toBe(true);
    const [plain] = await sql`select 1 from device_keys where key_hash = ${Buffer.from(deviceKey)}`;
    expect(plain).toBeUndefined();
  });

  it('requires a valid bearer key on protected routes', async () => {
    const id = crypto.randomUUID();
    const routes: [string, string][] = [['POST', '/sync'], ['POST', '/pair/code'], ['PUT', `/photos/${id}`], ['GET', `/photos/${id}`]];
    for (const [method, path] of routes) {
      expect((await t.req(path, { method })).status, `${method} ${path}`).toBe(401);
      expect((await t.req(path, { method, key: 'x'.repeat(43) })).status, `${method} ${path} bad key`).toBe(401);
      expect((await t.req(path, { method, headers: { Authorization: 'Basic abc' } })).status).toBe(401);
    }
  });

  it('rate-limits register per IP', async () => {
    const limited = makeApp(sql, { rateLimits: { register: { capacity: 2, refillPerSec: 0 } } });
    const ip = (x: string) => ({ method: 'POST', headers: { 'X-Real-IP': x } });
    const trusted = makeApp(sql, { trustProxy: true, rateLimits: { register: { capacity: 2, refillPerSec: 0 } } });
    expect((await limited.req('/auth/register', ip('1.1.1.1'))).status).toBe(201);
    expect((await limited.req('/auth/register', ip('1.1.1.1'))).status).toBe(201);
    expect((await limited.req('/auth/register', ip('2.2.2.2'))).status).toBe(429); // proxy'e güvenilmiyor → aynı kova
    expect((await trusted.req('/auth/register', ip('1.1.1.1'))).status).toBe(201);
    expect((await trusted.req('/auth/register', ip('1.1.1.1'))).status).toBe(201);
    expect((await trusted.req('/auth/register', ip('1.1.1.1'))).status).toBe(429);
    expect((await trusted.req('/auth/register', ip('2.2.2.2'))).status).toBe(201);
  });
});
