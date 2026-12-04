import { migrate } from '../src/migrate';
import { TEST_DB, testSql } from './env';

export default async function setup() {
  if (!process.env.TEST_DATABASE_URL) {
    const admin = testSql(process.env.POSTGRES_DB ?? 'coffem');
    try {
      const [exists] = await admin`select 1 from pg_database where datname = ${TEST_DB}`;
      if (!exists) await admin.unsafe(`create database ${TEST_DB}`);
    } finally {
      await admin.end();
    }
  }
  const sql = testSql();
  try {
    await migrate(sql);
  } finally {
    await sql.end();
  }
}
