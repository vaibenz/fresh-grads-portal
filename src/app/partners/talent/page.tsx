import { requirePartner } from "@/lib/auth";
import { all, run } from "@/lib/db";
import { PageHeader } from "@/components/ui";
import { partnerLogout } from "../actions";

export const metadata = { title: "Talent pool" };

type Row = { user_id: string; name: string; university: string; course: string; grad_year: number; headline: string; skills: string; desired_roles: string; contact_email: string };

export default async function Talent({ searchParams }: { searchParams: Promise<{ skill?: string; year?: string }> }) {
  const partner = await requirePartner();
  const sp = await searchParams;
  const where = ["t.opted_in = 1"];
  const args: (string | number)[] = [];
  if (sp.skill) {
    where.push("(t.skills LIKE ? OR t.headline LIKE ? OR u.course LIKE ?)");
    const like = `%${sp.skill}%`;
    args.push(like, like, like);
  }
  if (sp.year) {
    where.push("u.grad_year = ?");
    args.push(Number(sp.year));
  }
  const rows = await all<Row>(
    `SELECT t.user_id, u.name, u.university, u.course, u.grad_year, t.headline, t.skills, t.desired_roles, t.contact_email
     FROM talent_profiles t JOIN users u ON u.id = t.user_id WHERE ${where.join(" AND ")} ORDER BY t.updated_at DESC LIMIT 50`,
    args,
  );
  // Accountability log: graduates can see which partners viewed them.
  for (const r of rows) await run("INSERT INTO partner_profile_views (partner_id, user_id) VALUES (?, ?)", [partner.id, r.user_id]);

  return (
    <>
      <PageHeader title="Talent pool" intro={`Signed in as ${partner.name}. Showing only graduates who have opted in.`} />
      <div className="container-gl py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <form className="flex flex-wrap items-end gap-3" role="search">
            <div>
              <label htmlFor="skill" className="label">Skill or course</label>
              <input id="skill" name="skill" defaultValue={sp.skill} className="input" />
            </div>
            <div>
              <label htmlFor="year" className="label">Graduation year</label>
              <input id="year" name="year" type="number" defaultValue={sp.year} className="input w-32" />
            </div>
            <button className="btn-secondary">Search</button>
          </form>
          <form action={partnerLogout}><button className="btn-secondary">Sign out</button></form>
        </div>
        <p className="mb-3 text-sm text-ink-soft" role="status">{rows.length} graduates found</p>
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <li key={r.user_id} className="card">
              <h2 className="text-lg">{r.name}</h2>
              <p className="text-ink-soft">{r.course}, {r.university} ({r.grad_year})</p>
              {r.headline && <p className="mt-2">{r.headline}</p>}
              {r.skills && <p className="mt-2 text-sm"><strong>Skills:</strong> {r.skills}</p>}
              {r.desired_roles && <p className="text-sm"><strong>Looking for:</strong> {r.desired_roles}</p>}
              <a href={`mailto:${r.contact_email}`} className="mt-3 inline-block">{r.contact_email}</a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
