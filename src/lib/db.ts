import "server-only";
import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from "@libsql/client";
import { MIGRATIONS, SCHEMA } from "./schema";
import { seed } from "./seed";

let client: Client | null = null;
let ready: Promise<void> | null = null;

/** Local SQLite file in development; Turso (hosted libSQL, free tier) in production. */
function rawClient(): Client {
  if (!client) {
    client = createClient({
      // TURSO_* names are what the Vercel Turso integration sets. On Vercel with no database
      // configured, fall back to /tmp so a demo still runs (data resets when the server sleeps).
      url: process.env.DATABASE_URL ?? process.env.TURSO_DATABASE_URL ?? (process.env.VERCEL ? "file:/tmp/blankcanvas.db" : "file:blankcanvas.db"),
      authToken: process.env.DATABASE_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN,
    });
  }
  return client;
}

export async function getDb(): Promise<Client> {
  const c = rawClient();
  if (!ready) {
    ready = (async () => {
      await c.executeMultiple(SCHEMA);
      for (const m of MIGRATIONS) {
        try {
          await c.execute(m);
        } catch (e) {
          if (!/duplicate column/i.test(String(e))) throw e;
        }
      }
      await seed(c);
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  await ready;
  return c;
}

type Exec = Pick<Client, "execute"> | Pick<Transaction, "execute">;

/** Converts libSQL rows into plain objects that are safe to pass to client components. */
export function toObjects<T>(rs: ResultSet): T[] {
  return rs.rows.map((row) => {
    const o: Record<string, unknown> = {};
    rs.columns.forEach((col, i) => {
      const v = row[i];
      o[col] = typeof v === "bigint" ? Number(v) : v;
    });
    return o as T;
  });
}

export async function all<T>(sql: string, args: InArgs = [], ex?: Exec): Promise<T[]> {
  const e = ex ?? (await getDb());
  return toObjects<T>(await e.execute({ sql, args }));
}

export async function one<T>(sql: string, args: InArgs = [], ex?: Exec): Promise<T | null> {
  return (await all<T>(sql, args, ex))[0] ?? null;
}

export async function run(sql: string, args: InArgs = [], ex?: Exec): Promise<ResultSet> {
  const e = ex ?? (await getDb());
  return e.execute({ sql, args });
}

/** Runs fn inside a write transaction. SQLite serialises writers, so check-then-spend is race free. */
export async function withTx<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
  const c = await getDb();
  const tx = await c.transaction("write");
  try {
    const out = await fn(tx);
    await tx.commit();
    return out;
  } catch (e) {
    await tx.rollback();
    throw e;
  } finally {
    tx.close();
  }
}
