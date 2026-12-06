"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { run, withTx } from "@/lib/db";
import { CONSENT_VERSION } from "@/lib/config";
import { q } from "@/components/ui";

const Profile = z.object({
  headline: z.string().trim().max(140).optional().default(""),
  skills: z.string().trim().max(500).optional().default(""),
  desired_roles: z.string().trim().max(300).optional().default(""),
  contact_email: z.string().trim().email("Enter a valid contact email"),
  consent: z.string().optional(),
});

export async function saveProfile(form: FormData) {
  const user = await requireUser();
  const p = Profile.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(q("/profile", { error: p.error.issues[0].message }));
  const d = p.data;
  const optIn = d.consent === "on";

  await withTx(async (tx) => {
    const prev = await tx.execute({ sql: "SELECT opted_in FROM talent_profiles WHERE user_id = ?", args: [user.id] });
    const was = Number(prev.rows[0]?.opted_in ?? 0) === 1;
    await run(
      `INSERT INTO talent_profiles (user_id, opted_in, headline, skills, desired_roles, contact_email, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
       ON CONFLICT(user_id) DO UPDATE SET opted_in = excluded.opted_in, headline = excluded.headline, skills = excluded.skills,
         desired_roles = excluded.desired_roles, contact_email = excluded.contact_email, updated_at = excluded.updated_at`,
      [user.id, optIn ? 1 : 0, d.headline, d.skills, d.desired_roles, d.contact_email],
      tx,
    );
    if (optIn !== was) {
      await run("INSERT INTO consent_log (user_id, action, consent_version) VALUES (?, ?, ?)", [user.id, optIn ? "grant" : "withdraw", CONSENT_VERSION], tx);
    }
  });
  redirect(q("/profile", { ok: optIn ? "Saved. Verified employers can now find your profile." : "Saved. Your profile is hidden from employers." }));
}
