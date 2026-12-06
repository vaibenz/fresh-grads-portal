import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { resumeLimit, resumesLeftToday, sgDate } from "@/lib/rules";
import { isPlus } from "@/lib/plans";
import { Alert, Field, Flash, PageHeader, StatusBadge, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createResume } from "./actions";

export const metadata = { title: "Resume builder" };
export const maxDuration = 60;

export default async function ResumePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const used = (await one<{ n: number }>("SELECT COUNT(*) AS n FROM resumes WHERE user_id = ? AND sg_date = ?", [user.id, sgDate()]))?.n ?? 0;
  const plus = await isPlus(user.id);
  const left = resumesLeftToday(used, plus);
  const last = await one<{ input_json: string }>("SELECT input_json FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 1", [user.id]);
  const prev = last ? (JSON.parse(last.input_json) as Record<string, string>) : {};
  const history = await all<{ id: number; target_role: string; status: string; source: string | null; created_at: string }>(
    "SELECT id, target_role, status, source, created_at FROM resumes WHERE user_id = ? ORDER BY id DESC LIMIT 20",
    [user.id],
  );

  return (
    <>
      <PageHeader title="Resume builder" intro="Paste your rough notes. We turn them into a clean, one page resume tailored to the role you want. We only use what you write and never make up experience." />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Flash sp={sp} />
          <div className="mb-4">
            <Alert kind={left > 0 ? "info" : "warn"}>
              You have <strong>{left}</strong> of {resumeLimit(plus)} builds left today.
              {!plus && <> Need more? <Link href="/plus">Plus</Link> gives you {resumeLimit(true)} a day.</>}
            </Alert>
          </div>
          <form action={createResume} className="card">
            <Field label="Role you are applying for" name="targetRole" required defaultValue={prev.targetRole} placeholder="e.g. Graduate Software Engineer" />
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Full name" name="fullName" required defaultValue={prev.fullName ?? user.name} />
              <Field label="Email" name="email" type="email" required defaultValue={prev.email ?? user.email} />
            </div>
            <Field label="Phone" name="phone" defaultValue={prev.phone} />
            <Field label="Education" name="education" rows={4} required defaultValue={prev.education ?? `${user.university}\n${user.course}, ${user.grad_year}`} hint="One block per institution. First line is the school, following lines are details." />
            <Field label="Experience" name="experience" rows={6} defaultValue={prev.experience} hint="Separate each job with a blank line. First line: title, company, dates. Then what you did." />
            <Field label="Projects" name="projects" rows={5} defaultValue={prev.projects} hint="Separate each project with a blank line." />
            <Field label="Skills" name="skills" rows={2} required defaultValue={prev.skills} placeholder="Python, SQL, Excel, public speaking" />
            <SubmitButton pendingText="Building your resume…">Build resume</SubmitButton>
          </form>
        </div>
        <aside className="card self-start">
          <h2>Your resumes</h2>
          {history.length === 0 ? (
            <p className="mt-2 text-ink-soft">Nothing yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {history.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    {h.status === "done" ? <Link href={`/resume/${h.id}`}>{h.target_role}</Link> : h.target_role}
                    <span className="block text-xs text-ink-soft">{fmtDateTime(h.created_at)}{h.source ? ` · ${h.source === "ai" ? "AI" : "template"}` : ""}</span>
                  </span>
                  <StatusBadge status={h.status} />
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
