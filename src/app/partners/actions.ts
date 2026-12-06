"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { one, run } from "@/lib/db";
import { sha256 } from "@/lib/crypto";
import { clearPartnerSession, setPartnerSession } from "@/lib/session";
import { q } from "@/components/ui";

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
