import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createSql } from '../src/db';

/** Testler docker compose'daki gerçek Postgres'e (127.0.0.1:DB_HOST_PORT) bağlanır, ayrı `coffem_test` veritabanında. */
const envFile = fileURLToPath(new URL('../../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const TEST_DB = 'coffem_test';

export function testUrl(database = TEST_DB) {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const user = encodeURIComponent(process.env.POSTGRES_USER ?? 'coffem');
  const pw = encodeURIComponent(process.env.POSTGRES_PASSWORD ?? '');
  return `postgres://${user}:${pw}@127.0.0.1:${process.env.DB_HOST_PORT ?? 5432}/${database}`;
}

export const testSql = (database = TEST_DB) => createSql(testUrl(database), { max: 5 });
