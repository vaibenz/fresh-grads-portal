"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { all, one, run, withTx } from "@/lib/db";
import { refund } from "@/lib/tokens";
import { q } from "@/components/ui";
import { sha256 } from "@/lib/crypto";
import { cancelPlus, cancelPro, grantPlus, grantPro } from "@/lib/plans";

export async function setBookingStatus(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const status = String(form.get("status"));
  if (!["confirmed", "completed", "cancelled"].includes(status)) redirect(q("/admin", { error: "Invalid status" }));
  await withTx(async (tx) => {
    const b = await one<{ user_id: string; tokens: number; status: string }>("SELECT user_id, tokens, status FROM mentor_bookings WHERE id = ?", [id], tx);
    if (!b || b.status === "cancelled" || b.status === "completed") return;
    await run("UPDATE mentor_bookings SET status = ? WHERE id = ?", [status, id], tx);
    if (status === "cancelled") await refund(tx, b.user_id, b.tokens, "Refund: mentor session cancelled", `booking:${id}`);
  });
  redirect(q("/admin", { ok: `Booking #${id} marked ${status}.` }));
}

export async function decideMentorApplication(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const approve = form.get("decision") === "approve";
  const rate = Math.max(5, Math.min(200, Number(form.get("rate_tokens") ?? 30)));
  await withTx(async (tx) => {
    const a = await one<{ name: string; former_role: string; industry: string; years_exp: number; bio: string; languages: string }>(
      "SELECT * FROM mentor_applications WHERE id = ? AND status = 'pending'", [id], tx,
    );
    if (!a) return;
    await run("UPDATE mentor_applications SET status = ? WHERE id = ?", [approve ? "approved" : "rejected", id], tx);
    if (approve) {
      await run("INSERT INTO mentors (name, former_role, industry, years_exp, bio, rate_tokens, languages) VALUES (?,?,?,?,?,?,?)",
        [a.name, a.former_role, a.industry, a.years_exp, a.bio, rate, a.languages], tx);
    }
  });
  redirect(q("/admin", { ok: approve ? "Mentor approved and listed." : "Application rejected." }));
}

const Talk = z.object({
  title: z.string().trim().min(5).max(140),
  speaker: z.string().trim().min(2).max(80),
  company: z.string().trim().min(2).max(80),
  starts_at: z.string().min(10),
  venue: z.string().trim().min(2).max(140),
  capacity: z.coerce.number().int().min(1).max(5000),
  cost_tokens: z.coerce.number().int().min(1).max(500),
  description: z.string().trim().min(20).max(2000),
});

export async function createTalk(form: FormData) {
  await requireAdmin();
  const p = Talk.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(q("/admin", { error: `${String(p.error.issues[0].path[0])}: ${p.error.issues[0].message}` }));
  const d = p.data;
  // <input type="datetime-local"> gives local Singapore time without an offset.
  const startsAt = new Date(`${d.starts_at}:00+08:00`).toISOString();
  await run("INSERT INTO talks (title, speaker, company, starts_at, venue, capacity, cost_tokens, description) VALUES (?,?,?,?,?,?,?,?)",
    [d.title, d.speaker, d.company, startsAt, d.venue, d.capacity, d.cost_tokens, d.description]);
  redirect(q("/admin", { ok: "Talk published." }));
}

const Decision = z.object({
  id: z.coerce.number().int(),
  status: z.enum(["under_review", "approved", "rejected"]),
  approved_amount_sgd: z.coerce.number().int().min(0).optional(),
  approved_equity_pct: z.coerce.number().min(0).max(49).optional(),
  decision_note: z.string().trim().max(1000).optional().default(""),
});

export async function decideFunding(form: FormData) {
  await requireAdmin();
  const p = Decision.safeParse(Object.fromEntries([...form.entries()].filter(([, v]) => v !== "")));
  if (!p.success) redirect(q("/admin/funding", { error: p.error.issues[0].message }));
  const d = p.data;
  if (d.status === "approved" && (!d.approved_amount_sgd || !d.approved_equity_pct)) {
    redirect(q("/admin/funding", { error: "Approval needs an amount and an equity percentage." }));
  }
  await run(
    `UPDATE funding_applications SET status = ?, approved_amount_sgd = ?, approved_equity_pct = ?, decision_note = ?,
       decided_at = CASE WHEN ? IN ('approved','rejected') THEN datetime('now') ELSE decided_at END
     WHERE id = ? AND status NOT IN ('withdrawn')`,
    [d.status, d.approved_amount_sgd ?? null, d.approved_equity_pct ?? null, d.decision_note, d.status, d.id],
  );
  redirect(q("/admin/funding", { ok: `Application #${d.id} updated.` }));
}

export async function sendNewsletter(form: FormData) {
  await requireAdmin();
  const subject = String(form.get("subject") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();
  if (subject.length < 3 || body.length < 20) redirect(q("/admin/newsletter", { error: "Add a subject and at least 20 characters of content." }));
  const subs = await all<{ email: string }>("SELECT email FROM newsletter_subscribers");
  let delivery = "recorded only (no email provider configured)";
  const key = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM;
  if (key && from && subs.length) {
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(subs.map((s) => ({ from, to: [s.email], subject, text: `${body}\n\nYou are receiving this because you subscribed at Blank Canvas.` }))),
    });
    delivery = res.ok ? "sent via Resend" : `Resend error ${res.status}`;
  }
  await run("INSERT INTO newsletter_issues (subject, body, recipients, delivery) VALUES (?, ?, ?, ?)", [subject, body, subs.length, delivery]);
  redirect(q("/admin/newsletter", { ok: `Issue saved for ${subs.length} subscribers: ${delivery}.` }));
}

const NewPartner = z.object({
  name: z.string().trim().min(2, "Enter the organisation name").max(120),
  code: z.string().min(12, "Access codes must be at least 12 characters").max(200),
});

export async function addPartner(form: FormData) {
  await requireAdmin();
  const p = NewPartner.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(q("/admin/plans", { error: p.error.issues[0].message }));
  const r = await run("INSERT OR IGNORE INTO partners (name, access_code_hash) VALUES (?, ?)", [p.data.name, sha256(p.data.code)]);
  if (!r.rowsAffected) redirect(q("/admin/plans", { error: "That access code is already in use. Choose another." }));
  redirect(q("/admin/plans", { ok: `${p.data.name} added. Send them their access code privately.` }));
}

export async function setPartnerPlan(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (form.get("action") === "grant") await grantPro(id, "admin");
  else await cancelPro(id, "admin");
  redirect(q("/admin/plans", { ok: "Employer plan updated." }));
}

export async function setGradPlus(form: FormData) {
  await requireAdmin();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const u = await one<{ id: string; name: string }>("SELECT id, name FROM users WHERE lower(email) = ? AND onboarded = 1", [email]);
  if (!u) redirect(q("/admin/plans", { error: "No graduate with that email." }));
  if (form.get("action") === "grant") await grantPlus(u.id, "admin");
  else await cancelPlus(u.id, "admin");
  redirect(q("/admin/plans", { ok: `Plus updated for ${u.name}.` }));
}
