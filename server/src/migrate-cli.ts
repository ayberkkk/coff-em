import { createSql } from './db';
import { migrate } from './migrate';

const sql = createSql();
try {
  const applied = await migrate(sql);
  console.log(applied.length ? `applied: ${applied.join(', ')}` : 'migrations up to date');
} finally {
  await sql.end();
}
