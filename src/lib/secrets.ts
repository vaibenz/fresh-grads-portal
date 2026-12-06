import "server-only";
import { randomBytes } from "node:crypto";
import { getDb } from "./db";

const ENV = { session: "SESSION_SECRET", pepper: "NRIC_PEPPER" } as const;
const cache = new Map<string, Promise<string>>();

/**
 * Uses the env var when set. Otherwise (demo deployments and local dev) a random secret is
 * generated once and stored in the database, so every server instance shares it and no
 * secret ever has to be typed into a hosting dashboard. Live Singpass mode requires env vars.
 */
export function secret(name: keyof typeof ENV): Promise<string> {
  const fromEnv = process.env[ENV[name]];
  if (fromEnv) return Promise.resolve(fromEnv);
  if ((process.env.SINGPASS_MODE ?? "mock") === "live") {
    return Promise.reject(new Error(`${ENV[name]} must be set when SINGPASS_MODE=live`));
  }
  let p = cache.get(name);
  if (!p) {
    p = (async () => {
      const db = await getDb();
      await db.execute({ sql: "INSERT OR IGNORE INTO app_secrets (name, value) VALUES (?, ?)", args: [name, randomBytes(32).toString("hex")] });
      const r = await db.execute({ sql: "SELECT value FROM app_secrets WHERE name = ?", args: [name] });
      return String(r.rows[0].value);
    })();
    p.catch(() => cache.delete(name));
    cache.set(name, p);
  }
  return p;
}
