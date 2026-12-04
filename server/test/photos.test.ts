import { afterAll, describe, expect, it } from 'vitest';
import { makeApp } from './helpers';
import { testSql } from './env';
import { MAX_PHOTO_BYTES } from '../src/app';

const sql = testSql();
const t = makeApp(sql);
afterAll(() => sql.end());

const jpeg = (size = 64) => {
  const b = Buffer.alloc(size, 7);
  b.set([0xff, 0xd8, 0xff, 0xe0]);
  return b;
};
const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(16)]);
const put = (key: string, id: string, body: Buffer, type: string) =>
  t.req(`/photos/${id}`, { method: 'PUT', key, headers: { 'Content-Type': type }, body });

describe('photos', () => {
  it('put then get returns the same bytes and mime', async () => {
    const { deviceKey } = await t.register();
    const id = crypto.randomUUID();
    const body = jpeg(2048);
    expect((await put(deviceKey, id, body, 'image/jpeg')).status).toBe(204);
    const res = await t.req(`/photos/${id}`, { key: deviceKey });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/jpeg');
    expect(Buffer.from(await res.arrayBuffer()).equals(body)).toBe(true);

    // idempotent tekrar yükleme
    expect((await put(deviceKey, id, body, 'image/jpeg')).status).toBe(204);
    const w = crypto.randomUUID();
    expect((await put(deviceKey, w, webp, 'image/webp')).status).toBe(204);
  });

  it('photos are private to their user', async () => {
    const a = await t.register();
    const b = await t.register();
    const id = crypto.randomUUID();
    await put(a.deviceKey, id, jpeg(), 'image/jpeg');
    expect((await t.req(`/photos/${id}`, { key: b.deviceKey })).status).toBe(404);
  });

  it('rejects wrong mime, mismatched bytes, oversize, bad id', async () => {
    const { deviceKey } = await t.register();
    const id = crypto.randomUUID();
    expect((await put(deviceKey, id, jpeg(), 'image/gif')).status).toBe(415);
    expect((await put(deviceKey, id, jpeg(), 'text/html')).status).toBe(415);
    expect((await put(deviceKey, id, Buffer.from('<svg/>'), 'image/png')).status).toBe(415); // içerik PNG değil
    expect((await put(deviceKey, id, jpeg(MAX_PHOTO_BYTES + 1), 'image/jpeg')).status).toBe(413);
    expect((await put(deviceKey, id, jpeg(MAX_PHOTO_BYTES), 'image/jpeg')).status).toBe(204); // tam sınır
    expect((await put(deviceKey, 'nope', jpeg(), 'image/jpeg')).status).toBe(400);
    expect((await t.req(`/photos/${crypto.randomUUID()}`, { key: deviceKey })).status).toBe(404);
  });
});
