import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import type { ResumeInput, ResumeOutput } from "@/lib/resume-ai";
import { PageHeader } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";

export default async function ResumeView({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const row = await one<{ input_json: string; output_json: string | null; source: string }>(
    "SELECT input_json, output_json, source FROM resumes WHERE id = ? AND user_id = ? AND status = 'done'",
    [Number(id), user.id],
  );
  if (!row?.output_json) notFound();
  const input = JSON.parse(row.input_json) as ResumeInput;
  const r = JSON.parse(row.output_json) as ResumeOutput;

  const Section = ({ title, items }: { title: string; items: ResumeOutput["experience"] }) =>
    items.length ? (
      <section className="mt-5">
        <h2 className="border-b border-ink pb-1 text-sm font-bold uppercase tracking-wider">{title}</h2>
        {items.map((it, i) => (
          <div key={i} className="mt-2">
            <p className="font-semibold">{it.heading}</p>
            {it.subheading && <p className="text-sm italic">{it.subheading}</p>}
            <ul className="ml-5 list-disc text-sm">
              {it.bullets.map((b, j) => <li key={j}>{b}</li>)}
            </ul>
          </div>
        ))}
      </section>
    ) : null;

  return (
    <>
      <div className="no-print">
        <PageHeader title={`Resume: ${input.targetRole}`} crumbs={[{ href: "/resume", label: "Resume builder" }, { href: `/resume/${id}`, label: "View" }]} intro={row.source === "ai" ? "Written by AI from your notes. Check every line before you send it." : "Built from your notes using our standard template."} />
        <div className="container-gl pt-6"><PrintButton /></div>
      </div>
      <div className="container-gl py-6">
        <article className="mx-auto max-w-[210mm] bg-white p-10 shadow-sm print:p-0 print:shadow-none">
          <header className="text-center">
            <h1 className="text-2xl">{input.fullName}</h1>
            <p className="text-sm">{[input.email, input.phone].filter(Boolean).join(" | ")}</p>
          </header>
          <p className="mt-4 text-sm">{r.summary}</p>
          <Section title="Education" items={r.education} />
          <Section title="Experience" items={r.experience} />
          <Section title="Projects" items={r.projects} />
          {r.skills.length > 0 && (
            <section className="mt-5">
              <h2 className="border-b border-ink pb-1 text-sm font-bold uppercase tracking-wider">Skills</h2>
              {r.skills.map((s, i) => (
                <p key={i} className="mt-1 text-sm"><strong>{s.category}:</strong> {s.items}</p>
              ))}
            </section>
          )}
        </article>
      </div>
    </>
  );
}
