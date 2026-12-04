import postgres from 'postgres';

export type Sql = postgres.Sql<{ bigint: number }>;
export type Tx = postgres.TransactionSql<{ bigint: number }>;

/**
 * DATABASE_URL varsa onu, yoksa standart PG* ortam değişkenlerini kullanır
 * (PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE).
 * int8 (bigint) kolonları JS number olarak döner: ms zaman damgaları ve rev 2^53'ün çok altında.
 */
export function createSql(url = process.env.DATABASE_URL, options: postgres.Options<{}> = {}): Sql {
  const opts = {
    max: Number(process.env.PG_POOL_MAX ?? 10),
    onnotice: () => {},
    ...options,
    types: {
      bigint: {
        to: 20,
        from: [20],
        serialize: (x: number) => String(x),
        parse: (x: string) => Number(x),
      },
    },
  };
  return (url ? postgres(url, opts) : postgres(opts)) as unknown as Sql;
}
