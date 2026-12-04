import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Sql } from './db';

// Hem src/ (tsx) hem dist/ (bundle) için ../migrations = server/migrations
const DEFAULT_DIR = fileURLToPath(new URL('../migrations', import.meta.url));
const LOCK_ID = 0x0c0ffee; // aynı anda iki süreç migrate etmesin

/** migrations/*.sql dosyalarını ada göre sıralı, her biri bir kez olacak şekilde uygular. */
export async function migrate(sql: Sql, dir = DEFAULT_DIR): Promise<string[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();
  return sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${LOCK_ID})`;
    await tx`create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )`;
    const done = new Set((await tx<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));
    const applied: string[] = [];
    for (const file of files) {
      if (done.has(file)) continue;
      await tx.unsafe(await readFile(join(dir, file), 'utf8'));
      await tx`insert into schema_migrations (name) values (${file})`;
      applied.push(file);
    }
    return applied;
  });
}
