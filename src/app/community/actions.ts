"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { one, run, withTx } from "@/lib/db";
import { balance, spend } from "@/lib/tokens";
import { canBuyCommunityPass, sgMonth } from "@/lib/rules";
import { q } from "@/components/ui";
import { hasPass } from "@/lib/community";

export async function buyPass() {
  const user = await requireUser();
  const month = sgMonth();
  const result = await withTx(async (tx) => {
    const bal = await balance(user.id, tx);
    const owned = !!(await one("SELECT 1 AS x FROM community_passes WHERE user_id = ? AND month = ?", [user.id, month], tx));
    const check = canBuyCommunityPass(bal, owned);
    if (!check.ok) return { error: check.reason };
    await spend(tx, user.id, bal, `Startup Community pass (${month})`, `pass:${month}`);
    await run("INSERT INTO community_passes (user_id, month, tokens_spent) VALUES (?, ?, ?)", [user.id, month, bal], tx);
    return { ok: `Welcome to the Startup Community. You committed ${bal} tokens for ${month}.` };
  });
  redirect(q("/community", result));
}

const Post = z.object({
  title: z.string().trim().min(5, "Title is too short").max(140),
  body: z.string().trim().min(20, "Write at least 20 characters").max(5000),
});

export async function createPost(form: FormData) {
  const user = await requireUser();
  if (!(await hasPass(user.id))) redirect(q("/community", { error: "You need this month's pass to post." }));
  const p = Post.safeParse(Object.fromEntries(form));
  if (!p.success) redirect(q("/community", { error: p.error.issues[0].message }));
  const r = await run("INSERT INTO community_posts (user_id, title, body) VALUES (?, ?, ?)", [user.id, p.data.title, p.data.body]);
  redirect(`/community/${r.lastInsertRowid}`);
}

export async function reply(form: FormData) {
  const user = await requireUser();
  const postId = Number(form.get("postId"));
  if (!(await hasPass(user.id))) redirect(q("/community", { error: "You need this month's pass to reply." }));
  const body = String(form.get("body") ?? "").trim();
  if (body.length < 2 || body.length > 3000) redirect(q(`/community/${postId}`, { error: "Replies must be between 2 and 3000 characters." }));
  await run("INSERT INTO community_replies (post_id, user_id, body) VALUES (?, ?, ?)", [postId, user.id, body]);
  redirect(`/community/${postId}#replies`);
}
