import "server-only";
import { redirect } from "next/navigation";
import { one } from "./db";
import { readPartnerSession, readUserSession } from "./session";
import { ensureDailyGrant } from "./tokens";

export type User = {
  id: string;
  nric_masked: string;
  name: string;
  email: string | null;
  university: string | null;
  course: string | null;
  grad_year: number | null;
  role: "grad" | "admin";
  onboarded: number;
};

export async function currentUser(): Promise<User | null> {
  const s = await readUserSession();
  if (!s?.uid) return null;
  return one<User>("SELECT id, nric_masked, name, email, university, course, grad_year, role, onboarded FROM users WHERE id = ?", [s.uid]);
}

/** Gate for every signed-in page. Also credits the daily token allowance. */
export async function requireUser(opts: { allowNotOnboarded?: boolean } = {}): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (!u.onboarded && !opts.allowNotOnboarded) redirect("/onboarding");
  if (u.onboarded) await ensureDailyGrant(u.id);
  return u;
}

export async function requireAdmin(): Promise<User> {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/dashboard");
  return u;
}

export async function requirePartner(): Promise<{ id: number; name: string }> {
  const s = await readPartnerSession();
  const p = s?.pid ? await one<{ id: number; name: string }>("SELECT id, name FROM partners WHERE id = ?", [s.pid]) : null;
  if (!p) redirect("/partners?error=Please+sign+in+with+your+partner+access+code.");
  return p;
}
