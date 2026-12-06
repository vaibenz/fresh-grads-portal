import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { balance } from "@/lib/tokens";
import { resumeLimit, resumesLeftToday, sgDate, sgMonth } from "@/lib/rules";
import { isPlus } from "@/lib/plans";
import { TOKENS } from "@/lib/config";
import { Flash, PageHeader, StatusBadge, fmtDateTime } from "@/components/ui";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [bal, ledger, resumes, bookings, talks, pass, funding] = await Promise.all([
    balance(user.id),
    all<{ delta: number; reason: string; created_at: string }>("SELECT delta, reason, created_at FROM token_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 12", [user.id]),
    one<{ n: number }>("SELECT COUNT(*) AS n FROM resumes WHERE user_id = ? AND sg_date = ?", [user.id, sgDate()]),
    all<{ id: number; name: string; status: string; preferred_slot: string }>(
      "SELECT b.id, m.name, b.status, b.preferred_slot FROM mentor_bookings b JOIN mentors m ON m.id = b.mentor_id WHERE b.user_id = ? AND b.status IN ('requested','confirmed') ORDER BY b.id DESC",
      [user.id],
    ),
    all<{ title: string; starts_at: string }>(
      "SELECT t.title, t.starts_at FROM talk_registrations r JOIN talks t ON t.id = r.talk_id WHERE r.user_id = ? AND t.starts_at >= ? ORDER BY t.starts_at",
      [user.id, new Date().toISOString()],
    ),
    one<{ month: string }>("SELECT month FROM community_passes WHERE user_id = ? AND month = ?", [user.id, sgMonth()]),
    all<{ company_name: string; status: string }>("SELECT company_name, status FROM funding_applications WHERE user_id = ? ORDER BY id DESC", [user.id]),
  ]);
  const plus = await isPlus(user.id);
  const left = resumesLeftToday(resumes?.n ?? 0, plus);

  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} intro={`${user.course}, ${user.university}, class of ${user.grad_year}`} />
      <div className="container-gl py-8">
        <Flash sp={sp} />
        <div className="grid gap-4 md:grid-cols-3">
          <section id="tokens" className="card md:row-span-2" aria-labelledby="tokens-h">
            <h2 id="tokens-h">Your tokens</h2>
            <p className="mt-2 text-5xl font-bold text-brand">{bal}</p>
            <p className="text-ink-soft">+{TOKENS.DAILY_GRANT} every day you visit</p>
            <h3 className="mt-6 text-base">Recent activity</h3>
            <ul className="mt-2 divide-y divide-line text-sm">
              {ledger.map((l, i) => (
                <li key={i} className="flex justify-between py-2">
                  <span>
                    {l.reason}
                    <span className="block text-xs text-ink-soft">{fmtDateTime(l.created_at)}</span>
                  </span>
                  <span className={`font-semibold ${l.delta > 0 ? "text-ok" : "text-accent"}`}>{l.delta > 0 ? `+${l.delta}` : l.delta}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <h2>Resume builder</h2>
            <p className="mt-1 text-ink-soft">{left} of {resumeLimit(plus)} builds left today</p>
            <Link href="/resume" className="btn-primary mt-4">Build a resume</Link>
          </section>

          <section className="card">
            <h2>Startup community</h2>
            <p className="mt-1 text-ink-soft">{pass ? "You are a member this month." : "Not a member this month."}</p>
            <Link href="/community" className="btn-secondary mt-4">{pass ? "Go to community" : "Learn more"}</Link>
          </section>

          <section className="card">
            <h2>Mentor sessions</h2>
            {bookings.length === 0 ? (
              <p className="mt-1 text-ink-soft">No upcoming sessions.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {bookings.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2">
                    <span>{b.name}<span className="block text-xs text-ink-soft">{b.preferred_slot}</span></span>
                    <StatusBadge status={b.status} />
                  </li>
                ))}
              </ul>
            )}
            <Link href="/mentors" className="mt-4 inline-block">Find a mentor</Link>
          </section>

          <section className="card">
            <h2>Upcoming talks</h2>
            {talks.length === 0 ? (
              <p className="mt-1 text-ink-soft">You have not reserved any talks.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {talks.map((t) => (
                  <li key={t.title}>{t.title}<span className="block text-xs text-ink-soft">{fmtDateTime(t.starts_at)}</span></li>
                ))}
              </ul>
            )}
            <Link href="/talks" className="mt-4 inline-block">Browse talks</Link>
          </section>

          {funding.length > 0 && (
            <section className="card md:col-span-2">
              <h2>Funding applications</h2>
              <ul className="mt-2 space-y-2 text-sm">
                {funding.map((f, i) => (
                  <li key={i} className="flex justify-between">{f.company_name}<StatusBadge status={f.status} /></li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
