import { serve } from '@hono/node-server';
import { createApp, parseAdminEmails } from './app';
import { createSql } from './db';
import { createMailer, mailConfigFromEnv } from './mail';
import { migrate } from './migrate';

const port = Number(process.env.PORT ?? 8787);
const sql = createSql();

const applied = await migrate(sql);
console.log(applied.length ? `migrations applied: ${applied.join(', ')}` : 'migrations up to date');

const mailConfig = mailConfigFromEnv();
const mailer = createMailer(mailConfig);
const app = createApp({ sql, trustProxy: process.env.TRUST_PROXY === '1', mailer, appUrl: mailConfig.appUrl, adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS) });
const server = serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, (info) => {
  console.log(`coffem api listening on :${info.port}`);
});

const shutdown = () => {
  server.close(() => void sql.end({ timeout: 5 }).finally(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10_000).unref();
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
