"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { one, run, withTx } from "@/lib/db";
import { InsufficientTokensError, spend } from "@/lib/tokens";
import { q } from "@/components/ui";
import { isPlus } from "@/lib/plans";
import { mentorPrice } from "@/lib/rules";

const Booking = z.object({
  mentorId: z.coerce.number().int().positive(),
  topic: z.string().trim().min(10, "Tell your mentor a bit more about what you want to discuss (at least 10 characters).").max(1000),
  preferred_slot: z.string().trim().min(3, "Suggest when you are free.").max(200),
});

export async function bookMentor(form: FormData) {
  const user = await requireUser();
  const parsed = Booking.safeParse(Object.fromEntries(form));
  const back = `/mentors/${form.get("mentorId")}`;
  if (!parsed.success) redirect(q(back, { error: parsed.error.issues[0].message }));
  const d = parsed.data;

  const plus = await isPlus(user.id);
  let message: { ok?: string; error?: string };
  try {
    message = await withTx(async (tx) => {
      const m = await one<{ name: string; rate_tokens: number }>("SELECT name, rate_tokens FROM mentors WHERE id = ? AND active = 1", [d.mentorId], tx);
      if (!m) return { error: "That mentor is not taking bookings." };
      const price = mentorPrice(m.rate_tokens, plus);
      const r = await run(
        "INSERT INTO mentor_bookings (user_id, mentor_id, topic, preferred_slot, tokens, priority) VALUES (?, ?, ?, ?, ?, ?)",
        [user.id, d.mentorId, d.topic, d.preferred_slot, price, plus ? 1 : 0],
        tx,
      );
      await spend(tx, user.id, price, `Mentor session with ${m.name}`, `booking:${r.lastInsertRowid}`);
      return { ok: `Request sent to ${m.name}. We will email you once the session is confirmed.` };
    });
  } catch (e) {
    if (e instanceof InsufficientTokensError) message = { error: e.message };
    else throw e;
  }
  redirect(q(message.ok ? "/dashboard" : back, message));
}

const MentorApp = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email("Enter a valid email address"),
  former_role: z.string().trim().min(3, "Tell us your former role").max(120),
  industry: z.string().trim().min(2).max(60),
  years_exp: z.coerce.number().int().min(10, "Mentors have at least 10 years of experience").max(70),
  bio: z.string().trim().min(40, "Write at least 40 characters about how you can help").max(1500),
  languages: z.string().trim().min(2).max(120),
});

export async function applyAsMentor(form: FormData) {
  const parsed = MentorApp.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(q("/mentors/apply", { error: parsed.error.issues[0].message }));
  const d = parsed.data;
  await run("INSERT INTO mentor_applications (name, email, former_role, industry, years_exp, bio, languages) VALUES (?,?,?,?,?,?,?)", [
    d.name, d.email, d.former_role, d.industry, d.years_exp, d.bio, d.languages,
  ]);
  redirect(q("/mentors/apply", { ok: "Thank you. Our team will contact you within 5 working days." }));
}
