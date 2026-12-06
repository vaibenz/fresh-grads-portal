"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { run } from "@/lib/db";
import { isFreshGrad } from "@/lib/rules";
import { q } from "@/components/ui";

const Schema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(120),
  university: z.string().trim().min(2, "Enter your university").max(120),
  course: z.string().trim().min(2, "Enter your course").max(120),
  grad_year: z.coerce.number().int(),
  pdpa: z.literal("on", { message: "Please agree to the privacy statement to continue" }),
});

export async function completeOnboarding(form: FormData) {
  const user = await requireUser({ allowNotOnboarded: true });
  const parsed = Schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect(q("/onboarding", { error: parsed.error.issues[0].message }));
  const d = parsed.data;
  if (!isFreshGrad(d.grad_year)) {
    redirect(q("/onboarding", { error: "Blank Canvas is for fresh graduates: graduated in the last 2 years or graduating within the next year." }));
  }
  await run("UPDATE users SET name = ?, email = ?, university = ?, course = ?, grad_year = ?, onboarded = 1 WHERE id = ?", [
    d.name, d.email, d.university, d.course, d.grad_year, user.id,
  ]);
  redirect(q("/dashboard", { ok: "Welcome to Blank Canvas. Your first daily tokens are in." }));
}
