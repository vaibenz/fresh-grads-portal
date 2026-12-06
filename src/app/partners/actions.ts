"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, run } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { clearPartnerSession, setPartnerSession } from "@/lib/session";
import { q } from "@/components/ui";
import { requirePartner } from "@/lib/auth";
import { PLANS } from "@/lib/config";
import { sgMonth } from "@/lib/rules";
import { cancelPro, demoBilling, grantPro, isPro, paymentLink, revealsUsedThisMonth } from "@/lib/plans";

export async function partnerLogin(form: FormData) {
  const code = String(form.get("code") ?? "").trim();
  const p = code ? await one<{ id: number }>("SELECT id FROM partners WHERE access_code_hash = ?", [sha256(code)]) : null;
  if (!p) redirect(q("/partners", { error: "That access code is not valid." }));
  await setPartnerSession(p.id);
  redirect("/partners/talent");
}

export async function partnerLogout() {
  await clearPartnerSession();
  redirect(q("/partners", { ok: "Signed out." }));
}

const Sub = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid work email"), organisation: z.string().trim().min(2, "Enter your organisation").max(120) });

export async function subscribe(form: FormData) {
  const p = Sub.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(q("/partners", { error: p.error.issues[0].message }));
  await run("INSERT OR IGNORE INTO newsletter_subscribers (email, organisation) VALUES (?, ?)", [p.data.email, p.data.organisation]);
  redirect(q("/partners", { ok: "Subscribed to the Blank Canvas employer newsletter." }));
}

export async function reveal(form: FormData) {
  const partner = await requirePartner();
  const userId = String(form.get("userId") ?? "");
  const back = String(form.get("back") ?? "/partners/talent");
  const safeBack = back.startsWith("/partners/talent") ? back : "/partners/talent";
  const pro = await isPro(partner.id);
  const visible = await one("SELECT 1 AS x FROM talent_profiles WHERE user_id = ? AND opted_in = 1", [userId]);
  if (!visible) redirect(safeBack);
  if (!(await one("SELECT 1 AS x FROM partner_reveals WHERE partner_id = ? AND user_id = ?", [partner.id, userId]))) {
    if (!pro && (await revealsUsedThisMonth(partner.id)) >= PLANS.EMPLOYER_FREE.revealsPerMonth) {
      redirect(`${safeBack}${safeBack.includes("?") ? "&" : "?"}error=${encodeURIComponent("You have used all your reveals this month. Upgrade to Pro for unlimited reveals.")}`);
    }
    await run("INSERT OR IGNORE INTO partner_reveals (partner_id, user_id, month) VALUES (?, ?, ?)", [partner.id, userId, sgMonth()]);
    await run("INSERT INTO partner_profile_views (partner_id, user_id) VALUES (?, ?)", [partner.id, userId]);
  }
  redirect(`${safeBack}#u-${userId}`);
}

export async function upgradePro() {
  const partner = await requirePartner();
  const link = paymentLink("pro");
  if (link) redirect(link);
  if (!demoBilling("pro")) redirect(q("/partners/talent", { error: "Please contact us to upgrade to Pro." }));
  await grantPro(partner.id, "demo");
  redirect(q("/partners/talent", { ok: "Pro is active for 30 days. Demo site: no payment was taken." }));
}

export async function cancelProAction() {
  const partner = await requirePartner();
  await cancelPro(partner.id, "self");
  redirect(q("/partners/talent", { ok: "Pro cancelled. You are back on Starter." }));
}
