"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { one, run, withTx } from "@/lib/db";
import { resumeLimit, sgDate } from "@/lib/rules";
import { isPlus } from "@/lib/plans";
import { ResumeInput, buildResume } from "@/lib/resume-ai";
import { q } from "@/components/ui";

export async function createResume(form: FormData) {
  const user = await requireUser();
  const parsed = ResumeInput.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const i = parsed.error.issues[0];
    redirect(q("/resume", { error: `${String(i.path[0])}: ${i.message}` }));
  }
  const input = parsed.data;
  const day = sgDate();
  const limit = resumeLimit(await isPlus(user.id));

  // Reserve a slot atomically so parallel submits cannot exceed the daily limit.
  const id = await withTx(async (tx) => {
    const c = await one<{ n: number }>("SELECT COUNT(*) AS n FROM resumes WHERE user_id = ? AND sg_date = ?", [user.id, day], tx);
    if ((c?.n ?? 0) >= limit) return null;
    const r = await run("INSERT INTO resumes (user_id, sg_date, target_role, input_json) VALUES (?, ?, ?, ?)", [user.id, day, input.targetRole, JSON.stringify(input)], tx);
    return Number(r.lastInsertRowid);
  });
  if (id === null) redirect(q("/resume", { error: `You have used all ${limit} resume builds for today. Your limit resets at midnight.` }));

  try {
    const { output, source } = await buildResume(input);
    await run("UPDATE resumes SET output_json = ?, source = ?, status = 'done' WHERE id = ?", [JSON.stringify(output), source, id]);
  } catch (e) {
    console.error(e);
    await run("UPDATE resumes SET status = 'failed' WHERE id = ?", [id]);
    redirect(q("/resume", { error: "We could not build your resume. Please try again." }));
  }
  redirect(`/resume/${id}`);
}
