import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { reply } from "../actions";
import { hasPass } from "@/lib/community";

export default async function Thread({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  if (!(await hasPass(user.id))) redirect("/community");
  const { id } = await params;
  const sp = await searchParams;
  const post = await one<{ id: number; title: string; body: string; author: string; created_at: string }>(
    "SELECT p.id, p.title, p.body, u.name AS author, p.created_at FROM community_posts p JOIN users u ON u.id = p.user_id WHERE p.id = ?",
    [Number(id)],
  );
  if (!post) notFound();
  const replies = await all<{ id: number; body: string; author: string; created_at: string }>(
    "SELECT r.id, r.body, u.name AS author, r.created_at FROM community_replies r JOIN users u ON u.id = r.user_id WHERE r.post_id = ? ORDER BY r.id",
    [post.id],
  );
  return (
    <>
      <PageHeader title={post.title} crumbs={[{ href: "/community", label: "Startup community" }, { href: `/community/${post.id}`, label: "Thread" }]} intro={`${post.author} · ${fmtDateTime(post.created_at)}`} />
      <div className="container-gl max-w-3xl py-8">
        <Flash sp={sp} />
        <article className="card whitespace-pre-wrap">{post.body}</article>
        <h2 id="replies" className="mb-3 mt-8">{replies.length} {replies.length === 1 ? "reply" : "replies"}</h2>
        <ul className="space-y-3">
          {replies.map((r) => (
            <li key={r.id} className="card">
              <p className="text-sm font-semibold">{r.author} <span className="font-normal text-ink-soft">· {fmtDateTime(r.created_at)}</span></p>
              <p className="mt-1 whitespace-pre-wrap">{r.body}</p>
            </li>
          ))}
        </ul>
        <form action={reply} className="card mt-6">
          <input type="hidden" name="postId" value={post.id} />
          <label htmlFor="body" className="label">Your reply</label>
          <textarea id="body" name="body" rows={4} required className="input mb-4" />
          <SubmitButton>Reply</SubmitButton>
        </form>
      </div>
    </>
  );
}
