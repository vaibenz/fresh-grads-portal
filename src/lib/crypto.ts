import "server-only";
import { createHash, createHmac } from "node:crypto";

function pepper(): string {
  const p = process.env.NRIC_PEPPER;
  if (!p && process.env.NODE_ENV === "production") throw new Error("NRIC_PEPPER must be set in production");
  return p ?? "dev-only-pepper-change-me";
}

/** Keyed hash so a leaked database cannot be reversed with a table of all ~10M valid NRICs. */
export function hashNric(nric: string): string {
  return createHmac("sha256", pepper()).update(nric.trim().toUpperCase()).digest("hex");
}

export function sha256(s: string): string {
  return createHash("sha256").update(s).digest("hex");
}
