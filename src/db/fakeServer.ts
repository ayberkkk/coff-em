// Testler için /api sözleşmesini taklit eden bellek içi sunucu (shared/sync.ts).
import type { SyncBean, SyncEntry, SyncRequest, SyncSetting } from '../../shared/sync';

export function createFakeServer() {
  let rev = 0;
  const keys = new Map<string, string>(); // deviceKey → userId
  const codes = new Map<string, string>(); // code → userId
  const entries = new Map<string, SyncEntry & { userId: string; rev: number }>();
  const settings = new Map<string, SyncSetting & { userId: string; rev: number }>();
  const beans = new Map<string, SyncBean & { userId: string; rev: number }>();
  const photos = new Map<string, Blob>();
  const calls: string[] = [];
  let failNext = 0;

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchImpl: typeof fetch = async (input, init) => {
    const url = String(input).replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    calls.push(`${method} ${url}`);
    if (failNext > 0) {
      failNext--;
      return new Response('boom', { status: 503 });
    }
    const auth = new Headers(init?.headers).get('Authorization')?.replace('Bearer ', '');
    const user = auth ? keys.get(auth) : undefined;

    if (url === '/auth/register') {
      const userId = crypto.randomUUID();
      const deviceKey = 'k-' + crypto.randomUUID();
      keys.set(deviceKey, userId);
      return json({ userId, deviceKey });
    }
    if (url === '/pair/claim') {
      const { code } = JSON.parse(String(init!.body));
      const userId = codes.get(code);
      if (!userId) return json({ error: 'invalid' }, 400);
      codes.delete(code);
      // Eski anonim hesabın verisini hedefe taşı (shared/sync.ts sözleşmesi)
      const oldUser = auth ? keys.get(auth) : undefined;
      if (oldUser && oldUser !== userId) {
        for (const e of entries.values()) if (e.userId === oldUser) { e.userId = userId; e.rev = ++rev; }
        for (const b of beans.values()) if (b.userId === oldUser) { b.userId = userId; b.rev = ++rev; }
        for (const [k, p] of [...photos]) if (k.startsWith(oldUser + ':')) { photos.delete(k); photos.set(userId + k.slice(oldUser.length), p); }
        keys.delete(auth!);
      }
      const deviceKey = 'k-' + crypto.randomUUID();
      keys.set(deviceKey, userId);
      return json({ userId, deviceKey });
    }
    if (!user) return json({ error: 'unauthorized' }, 401);
    if (url === '/pair/code') {
      const code = 'COFF-TEST-' + codes.size;
      codes.set(code, user);
      return json({ code, expiresAt: Date.now() + 600_000 });
    }
    if (url === '/sync') {
      const req = JSON.parse(String(init!.body)) as SyncRequest;
      for (const e of req.entries) {
        const cur = entries.get(e.id);
        if (cur && cur.userId !== user) continue;
        if (!cur || e.updatedAt > cur.updatedAt) entries.set(e.id, { ...e, userId: user, rev: ++rev });
      }
      for (const b of req.beans ?? []) {
        const cur = beans.get(b.id);
        if (cur && cur.userId !== user) continue;
        if (!cur || b.updatedAt > cur.updatedAt) beans.set(b.id, { ...b, userId: user, rev: ++rev });
      }
      for (const s of req.settings) {
        const k = user + ':' + s.key;
        const cur = settings.get(k);
        if (!cur || s.updatedAt > cur.updatedAt) settings.set(k, { ...s, userId: user, rev: ++rev });
      }
      const outE = [...entries.values()].filter((e) => e.userId === user && e.rev > req.since);
      const outS = [...settings.values()].filter((s) => s.userId === user && s.rev > req.since);
      const outB = [...beans.values()].filter((b) => b.userId === user && b.rev > req.since);
      return json({
        beans: outB.map(({ userId: _u, rev: _r, ...b }) => b),
        entries: outE.map(({ userId: _u, rev: _r, ...e }) => e),
        settings: outS.map(({ userId: _u, rev: _r, ...s }) => s),
        cursor: rev,
      });
    }
    const m = url.match(/^\/photos\/(.+)$/);
    if (m) {
      const k = user + ':' + m[1];
      if (method === 'PUT') {
        photos.set(k, init!.body as Blob);
        return new Response(null, { status: 204 });
      }
      const b = photos.get(k);
      return b ? new Response(b, { headers: { 'Content-Type': b.type } }) : new Response(null, { status: 404 });
    }
    return new Response(null, { status: 404 });
  };

  return {
    fetch: fetchImpl,
    entries,
    beans,
    photos,
    calls,
    failOnce: (n = 1) => { failNext = n; },
    /** Başka bir cihazdan doğrudan sunucuya yazılmış gibi */
    serverWrite(userId: string, e: SyncEntry) {
      entries.set(e.id, { ...e, userId, rev: ++rev });
    },
    serverWriteBean(userId: string, b: SyncBean) {
      beans.set(b.id, { ...b, userId, rev: ++rev });
    },
    userOf: (deviceKey: string) => keys.get(deviceKey),
  };
}
