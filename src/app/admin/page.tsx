import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { Field, Flash, PageHeader, StatusBadge } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { createTalk, decideMentorApplication, setBookingStatus } from "./actions";

export const metadata = { title: "Admin" };

export default async function Admin({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const stats = await one<{ users: number; opted: number; bookings: number; funding: number; subs: number }>(`SELECT
    (SELECT COUNT(*) FROM users WHERE onboarded = 1) AS users,
    (SELECT COUNT(*) FROM talent_profiles WHERE opted_in = 1) AS opted,
    (SELECT COUNT(*) FROM mentor_bookings WHERE status = 'requested') AS bookings,
    (SELECT COUNT(*) FROM funding_applications WHERE status IN ('submitted','under_review')) AS funding,
    (SELECT COUNT(*) FROM newsletter_subscribers) AS subs`);
  const bookings = await all<{ id: number; priority: number; grad: string; mentor: string; topic: string; preferred_slot: string; status: string; tokens: number }>(
    `SELECT b.id, b.priority, u.name AS grad, m.name AS mentor, b.topic, b.preferred_slot, b.status, b.tokens FROM mentor_bookings b
     JOIN users u ON u.id = b.user_id JOIN mentors m ON m.id = b.mentor_id WHERE b.status IN ('requested','confirmed') ORDER BY b.priority DESC, b.id`,
  );
  const apps = await all<{ id: number; name: string; email: string; former_role: string; industry: string; years_exp: number; bio: string }>(
    "SELECT * FROM mentor_applications WHERE status = 'pending' ORDER BY id",
  );

  const Stat = ({ label, n }: { label: string; n: number }) => (
    <div className="card"><p className="text-sm text-ink-soft">{label}</p><p className="text-3xl font-bold">{n}</p></div>
  );

  return (
    <>
      <PageHeader title="Admin" intro={<>Operations console. <Link href="/admin/funding">Funding applications</Link> · <Link href="/admin/newsletter">Newsletter</Link> · <Link href="/admin/plans">Plans and employers</Link></>} />
      <div className="container-gl space-y-8 py-8">
        <Flash sp={sp} />
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Active graduates" n={stats?.users ?? 0} />
          <Stat label="In talent pool" n={stats?.opted ?? 0} />
          <Stat label="Booking requests" n={stats?.bookings ?? 0} />
          <Stat label="Open funding apps" n={stats?.funding ?? 0} />
          <Stat label="Newsletter subscribers" n={stats?.subs ?? 0} />
        </div>

        <section className="card overflow-x-auto">
          <h2 className="mb-3">Mentor bookings</h2>
          {bookings.length === 0 ? <p className="text-ink-soft">Nothing to action.</p> : (
            <table className="table-gl">
              <thead><tr><th>#</th><th>Graduate</th><th>Mentor</th><th>Topic</th><th>Slot</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id}</td><td>{b.grad}{b.priority ? <span className="badge ml-1 bg-brand-light text-brand-dark">Plus</span> : null}</td><td>{b.mentor}</td><td className="max-w-xs">{b.topic}</td><td>{b.preferred_slot}</td><td><StatusBadge status={b.status} /></td>
                    <td className="space-x-2 whitespace-nowrap">
                      {(b.status === "requested" ? ["confirmed", "cancelled"] : ["completed", "cancelled"]).map((s) => (
                        <form key={s} action={setBookingStatus} className="inline">
                          <input type="hidden" name="id" value={b.id} /><input type="hidden" name="status" value={s} />
                          <button className="text-sm underline">{s === "confirmed" ? "Confirm" : s === "completed" ? "Complete" : `Cancel and refund ${b.tokens}`}</button>
                        </form>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h2 className="mb-3">Mentor applications</h2>
          {apps.length === 0 ? <p className="text-ink-soft">No pending applications.</p> : (
            <ul className="space-y-4">
              {apps.map((a) => (
                <li key={a.id} className="rounded-md border border-line p-4">
                  <p className="font-semibold">{a.name} <span className="font-normal text-ink-soft">({a.email})</span></p>
                  <p className="text-sm text-ink-soft">{a.former_role} · {a.industry} · {a.years_exp} years</p>
                  <p className="mt-2 text-sm">{a.bio}</p>
                  <form action={decideMentorApplication} className="mt-3 flex flex-wrap items-end gap-3">
                    <input type="hidden" name="id" value={a.id} />
                    <div><label htmlFor={`rate-${a.id}`} className="label text-sm">Rate (tokens)</label><input id={`rate-${a.id}`} name="rate_tokens" type="number" defaultValue={30} min={5} max={200} className="input w-28" /></div>
                    <button name="decision" value="approve" className="btn-primary">Approve</button>
                    <button name="decision" value="reject" className="btn-secondary">Reject</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card max-w-3xl">
          <h2 className="mb-4">Publish an industry talk</h2>
          <form action={createTalk}>
            <Field label="Title" name="title" required />
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Speaker" name="speaker" required />
              <Field label="Company" name="company" required />
              <Field label="Starts at (Singapore time)" name="starts_at" type="datetime-local" required />
              <Field label="Venue" name="venue" required />
              <Field label="Capacity" name="capacity" type="number" min={1} required />
              <Field label="Cost (tokens)" name="cost_tokens" type="number" min={1} required />
            </div>
            <Field label="Description" name="description" rows={3} required />
            <SubmitButton>Publish talk</SubmitButton>
          </form>
        </section>
      </div>
    </>
  );
}
