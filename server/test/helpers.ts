import { randomUUID } from 'node:crypto';
import type { RegisterResponse, SyncBean, SyncEntry, SyncRequest, SyncResponse } from '../../shared/sync';
import { createApp, type AppOptions } from '../src/app';
import type { Sql } from '../src/db';

const generous = { capacity: 10_000, refillPerSec: 10_000 };

export function makeApp(sql: Sql, opts: Partial<AppOptions> = {}) {
  const app = createApp({ sql, log: () => {}, ...opts, rateLimits: { register: generous, claim: generous, signup: generous, login: generous, loginEmail: generous, password: generous, resetRequest: generous, resetRequestEmail: generous, resetConfirm: generous, ...opts.rateLimits } });

  const req = (path: string, init: RequestInit & { key?: string; json?: unknown } = {}) => {
    const headers = new Headers(init.headers);
    if (init.key) headers.set('Authorization', `Bearer ${init.key}`);
    let body = init.body;
    if (init.json !== undefined) {
      headers.set('Content-Type', 'application/json');
      body = JSON.stringify(init.json);
    }
    return app.request(`/api${path}`, { ...init, headers, body });
  };

  return {
    app,
    req,
    async register(): Promise<RegisterResponse> {
      const res = await req('/auth/register', { method: 'POST' });
      if (res.status !== 201) throw new Error(`register ${res.status}`);
      return (await res.json()) as never;
    },
    async sync(key: string, body: Partial<SyncRequest>): Promise<SyncResponse> {
      const res = await req('/sync', { method: 'POST', key, json: { since: 0, entries: [], settings: [], ...body } });
      if (res.status !== 200) throw new Error(`sync ${res.status}: ${await res.text()}`);
      return (await res.json()) as never;
    },
  };
}

export function entry(overrides: Partial<SyncEntry> = {}): SyncEntry {
  const now = Date.now();
  return {
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
    name: 'Sabah V60',
    drinkId: 'v60',
    place: { kind: 'home' },
    rating: 4,
    taste: { acidity: 3, body: 2, sweetness: 3, bitterness: 2 },
    tags: ['fruity', 'floral'],
    note: 'Etiyopya, hafif kavrum',
    caffeineMg: 120,
    favorite: false,
    neverAgain: false,
    ...overrides,
  };
}

export function bean(overrides: Partial<SyncBean> = {}): SyncBean {
  const now = Date.now();
  return {
    id: randomUUID(),
    createdAt: now,
    updatedAt: now,
    name: 'Kenya AA',
    roaster: 'Kronotrop',
    regionId: 'kenya',
    origin: 'Nyeri',
    process: 'Yıkanmış',
    roast: 'light',
    notes: ['frenk üzümü', 'greyfurt'],
    profile: { acidity: 5, body: 3, sweetness: 3, bitterness: 1 },
    finished: false,
    ...overrides,
  };
}
