import "server-only";
import { one, run } from "./db";
import { PLANS } from "./config";
import { extendUntil, isActive, sgMonth } from "./rules";
import { mode } from "./singpass";

export type PlanKind = "plus" | "pro";

/** Optional hosted checkout links (e.g. Stripe Payment Links). Without one, demo mode upgrades instantly. */
export function paymentLink(kind: PlanKind): string | undefined {
  return kind === "plus" ? process.env.PLUS_PAYMENT_LINK : process.env.EMPLOYER_PRO_PAYMENT_LINK;
}

/** True when upgrades are free, instant demo upgrades (no payment provider configured, mock Singpass). */
export function demoBilling(kind: PlanKind): boolean {
  return mode === "mock" && !paymentLink(kind);
}

export async function isPlus(userId: string): Promise<boolean> {
  const r = await one<{ plus_until: string | null }>("SELECT plus_until FROM users WHERE id = ?", [userId]);
  return isActive(r?.plus_until);
}

export async function isPro(partnerId: number): Promise<boolean> {
  const r = await one<{ pro_until: string | null }>("SELECT pro_until FROM partners WHERE id = ?", [partnerId]);
  return isActive(r?.pro_until);
}

export async function grantPlus(userId: string, source: string): Promise<string> {
  const r = await one<{ plus_until: string | null }>("SELECT plus_until FROM users WHERE id = ?", [userId]);
  const until = extendUntil(r?.plus_until, PLANS.PLUS.days);
  await run("UPDATE users SET plus_until = ? WHERE id = ?", [until, userId]);
  await run("INSERT INTO plan_events (subject_type, subject_id, plan, action, until, source) VALUES ('user', ?, 'plus', 'grant', ?, ?)", [userId, until, source]);
  return until;
}

export async function cancelPlus(userId: string, source: string) {
  await run("UPDATE users SET plus_until = NULL WHERE id = ?", [userId]);
  await run("INSERT INTO plan_events (subject_type, subject_id, plan, action, source) VALUES ('user', ?, 'plus', 'cancel', ?)", [userId, source]);
}

export async function grantPro(partnerId: number, source: string): Promise<string> {
  const r = await one<{ pro_until: string | null }>("SELECT pro_until FROM partners WHERE id = ?", [partnerId]);
  const until = extendUntil(r?.pro_until, PLANS.EMPLOYER_PRO.days);
  await run("UPDATE partners SET pro_until = ? WHERE id = ?", [until, partnerId]);
  await run("INSERT INTO plan_events (subject_type, subject_id, plan, action, until, source) VALUES ('partner', ?, 'pro', 'grant', ?, ?)", [String(partnerId), until, source]);
  return until;
}

export async function cancelPro(partnerId: number, source: string) {
  await run("UPDATE partners SET pro_until = NULL WHERE id = ?", [partnerId]);
  await run("INSERT INTO plan_events (subject_type, subject_id, plan, action, source) VALUES ('partner', ?, 'pro', 'cancel', ?)", [String(partnerId), source]);
}

export async function revealsUsedThisMonth(partnerId: number): Promise<number> {
  const r = await one<{ n: number }>("SELECT COUNT(*) AS n FROM partner_reveals WHERE partner_id = ? AND month = ?", [partnerId, sgMonth()]);
  return r?.n ?? 0;
}
