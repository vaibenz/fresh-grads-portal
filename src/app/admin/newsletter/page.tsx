import { requireAdmin } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { Field, Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { sendNewsletter } from "../actions";

export const metadata = { title: "Newsletter" };

export default async function Newsletter({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const subs = (await one<{ n: number }>("SELECT COUNT(*) AS n FROM newsletter_subscribers"))?.n ?? 0;
  // Aggregated statistics only. Groups smaller than 5 are suppressed so nobody can be singled out.
  const byCourse = await all<{ course: string; grads: number }>(
    "SELECT u.course, COUNT(*) AS grads FROM talent_profiles t JOIN users u ON u.id = t.user_id WHERE t.opted_in = 1 GROUP BY u.course HAVING COUNT(*) >= 5 ORDER BY grads DESC LIMIT 10",
  );
  const total = (await one<{ n: number }>("SELECT COUNT(*) AS n FROM talent_profiles WHERE opted_in = 1"))?.n ?? 0;
  const issues = await all<{ subject: string; recipients: number; delivery: string; created_at: string }>("SELECT subject, recipients, delivery, created_at FROM newsletter_issues ORDER BY id DESC LIMIT 20");
  const draft = `This month on Blank Canvas\n\n${total} Singpass verified graduates are open to opportunities.\n${byCourse.map((c) => `${c.course}: ${c.grads}`).join("\n") || "(Course breakdown appears once a course has 5 or more graduates.)"}\n\nSign in to the partner portal to view profiles.`;

  return (
    <>
      <PageHeader title="Employer newsletter" crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/newsletter", label: "Newsletter" }]} intro={`${subs} subscribers. The draft below uses aggregated figures only.`} />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-[1.5fr_1fr]">
        <form action={sendNewsletter} className="card">
          <Flash sp={sp} />
          <Field label="Subject" name="subject" required defaultValue="Blank Canvas: graduate talent update" />
          <Field label="Body" name="body" rows={12} required defaultValue={draft} />
          <SubmitButton>Send to {subs} subscribers</SubmitButton>
        </form>
        <aside className="card self-start">
          <h2>Past issues</h2>
          <ul className="mt-3 divide-y divide-line text-sm">
            {issues.map((i, n) => (
              <li key={n} className="py-2">{i.subject}<span className="block text-xs text-ink-soft">{fmtDateTime(i.created_at)} · {i.recipients} recipients · {i.delivery}</span></li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
