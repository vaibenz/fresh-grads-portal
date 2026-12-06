"use server";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { one, run, withTx } from "@/lib/db";
import { InsufficientTokensError, spend } from "@/lib/tokens";
import { q } from "@/components/ui";

export async function registerTalk(form: FormData) {
  const user = await requireUser();
  const talkId = Number(form.get("talkId"));
  let msg: { ok?: string; error?: string };
  try {
    msg = await withTx(async (tx) => {
      const t = await one<{ title: string; cost_tokens: number; capacity: number; starts_at: string; taken: number }>(
        "SELECT title, cost_tokens, capacity, starts_at, (SELECT COUNT(*) FROM talk_registrations WHERE talk_id = talks.id) AS taken FROM talks WHERE id = ?",
        [talkId],
        tx,
      );
      if (!t) return { error: "That talk no longer exists." };
      if (new Date(t.starts_at) < new Date()) return { error: "That talk has already started." };
      if (await one("SELECT 1 AS x FROM talk_registrations WHERE talk_id = ? AND user_id = ?", [talkId, user.id], tx)) return { error: "You already have a seat." };
      if (t.taken >= t.capacity) return { error: "Sorry, this talk is full." };
      await run("INSERT INTO talk_registrations (talk_id, user_id) VALUES (?, ?)", [talkId, user.id], tx);
      await spend(tx, user.id, t.cost_tokens, `Talk: ${t.title}`, `talk:${talkId}`);
      return { ok: `Seat reserved for "${t.title}". The joining link will be emailed to you.` };
    });
  } catch (e) {
    if (e instanceof InsufficientTokensError) msg = { error: e.message };
    else throw e;
  }
  redirect(q("/talks", msg));
}
