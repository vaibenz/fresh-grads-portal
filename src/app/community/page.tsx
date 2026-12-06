import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { balance } from "@/lib/tokens";
import { TOKENS } from "@/lib/config";
import { sgMonth } from "@/lib/rules";
import { Alert, Field, Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { buyPass, createPost } from "./actions";
import { hasPass } from "@/lib/community";

export const metadata = { title: "Startup community" };

export default async function Community({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const member = await hasPass(user.id);

  if (!member) {
    const bal = await balance(user.id);
    return (
      <>
        <PageHeader title="Startup community" intro="A members only space for graduates building something: share progress, find co-founders and get feedback from peers." />
        <div className="container-gl max-w-2xl py-8">
          <Flash sp={sp} />
          <div className="card">
            <h2>Join for {sgMonth()}</h2>
            <p className="mt-2">
              Membership costs <strong>all of your tokens</strong> at the time you join, with a minimum of {TOKENS.COMMUNITY_PASS_MIN}. It lasts until the end of this calendar month. We ask for a real commitment so the community stays small and serious.
            </p>
            <p className="mt-4 text-lg">Your balance: <strong>{bal} tokens</strong></p>
            {bal < TOKENS.COMMUNITY_PASS_MIN ? (
              <div className="mt-4">
                <Alert kind="warn">You need {TOKENS.COMMUNITY_PASS_MIN - bal} more tokens. At {TOKENS.DAILY_GRANT} a day that is about {Math.ceil((TOKENS.COMMUNITY_PASS_MIN - bal) / TOKENS.DAILY_GRANT)} more days.</Alert>
              </div>
            ) : (
              <form action={buyPass} className="mt-4">
                <SubmitButton>Commit {bal} tokens and join</SubmitButton>
              </form>
            )}
          </div>
        </div>
      </>
    );
  }

  const posts = await all<{ id: number; title: string; author: string; created_at: string; replies: number }>(
    `SELECT p.id, p.title, u.name AS author, p.created_at, (SELECT COUNT(*) FROM community_replies r WHERE r.post_id = p.id) AS replies
     FROM community_posts p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 50`,
  );
  return (
    <>
      <PageHeader title="Startup community" intro={`You are a member for ${sgMonth()}.`} />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <Flash sp={sp} />
          <h2 className="mb-3">Latest threads</h2>
          {posts.length === 0 ? (
            <p className="card text-ink-soft">No threads yet. Start the first one.</p>
          ) : (
            <ul className="space-y-3">
              {posts.map((p) => (
                <li key={p.id} className="card">
                  <Link href={`/community/${p.id}`} className="text-lg font-semibold">{p.title}</Link>
                  <p className="mt-1 text-sm text-ink-soft">{p.author} · {fmtDateTime(p.created_at)} · {p.replies} {p.replies === 1 ? "reply" : "replies"}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside>
          <form action={createPost} className="card">
            <h2 className="mb-4">Start a thread</h2>
            <Field label="Title" name="title" required />
            <Field label="Message" name="body" rows={6} required />
            <SubmitButton>Post</SubmitButton>
          </form>
        </aside>
      </div>
    </>
  );
}
