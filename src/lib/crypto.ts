import "server-only";
import { createHash, createHmac } from "node:crypto";
import { secret } from "./secrets";

/** Keyed hash so a leaked database cannot be reversed with a table of all ~10M valid NRICs. */
export async function hashNric(nric: string): Promise<string> {
  return createHmac("sha256", await secret("pepper")).update(nric.trim().toUpperCase()).digest("hex");
}

export function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}
