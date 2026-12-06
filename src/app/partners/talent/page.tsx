import { requirePartner } from "@/lib/auth";
import { all, run } from "@/lib/db";
import { PLANS } from "@/lib/config";
import { isActive, revealsLeft } from "@/lib/rules";
import { demoBilling, revealsUsedThisMonth } from "@/lib/plans";
import { one } from "@/lib/db";
import { Alert, Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { cancelProAction, partnerLogout, reveal, upgradePro } from "../actions";

export const metadata = { title: "Talent pool" };

type Row = { user_id: string; name: string; university: string; course: string; grad_year: number; headline: string; skills: string; desired_roles: string; contact_email: string; revealed: number };

export default async function Talent({ searchParams }: { searchParams: Promise<{ skill?: string; year?: string; error?: string; ok?: string }> }) {
  const partner = await requirePartner();
  const sp = await searchParams;
  const p = await one<{ pro_until: string | null }>("SELECT pro_until FROM partners WHERE id = ?", [partner.id]);
  const pro = isActive(p?.pro_until);
  const left = revealsLeft(await revealsUsedThisMonth(partner.id), pro);

  const where = ["t.opted_in = 1"];
  const args: (string | number)[] = [partner.id];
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
    `SELECT t.user_id, u.name, u.university, u.course, u.grad_year, t.headline, t.skills, t.desired_roles, t.contact_email,
            EXISTS (SELECT 1 FROM partner_reveals r WHERE r.partner_id = ? AND r.user_id = t.user_id) AS revealed
     FROM talent_profiles t JOIN users u ON u.id = t.user_id WHERE ${where.join(" AND ")} ORDER BY t.updated_at DESC LIMIT 50`,
    args,
  );
  // Pro sees everyone, so every profile shown counts as a view. Starter views are logged on reveal.
  if (pro) for (const r of rows) await run("INSERT INTO partner_profile_views (partner_id, user_id) VALUES (?, ?)", [partner.id, r.user_id]);

  const backParams = new URLSearchParams();
  if (sp.skill) backParams.set("skill", sp.skill);
  if (sp.year) backParams.set("year", sp.year);
  const back = `/partners/talent${backParams.size ? `?${backParams}` : ""}`;

  return (
    <>
      <PageHeader title="Talent pool" intro={`Signed in as ${partner.name}. Showing only graduates who have opted in.`} />
      <div className="container-gl py-8">
        <Flash sp={sp} />
        <section className="card mb-6 flex flex-wrap items-center justify-between gap-4" aria-label="Your plan">
          {pro ? (
            <>
              <p><span className="badge bg-ink text-white">Pro</span> Unlimited reveals, active until {fmtDateTime(p!.pro_until!)}</p>
              <form action={cancelProAction}><SubmitButton variant="secondary">Cancel Pro</SubmitButton></form>
            </>
          ) : (
            <>
              <p>
                <span className="badge bg-canvas text-ink">Starter</span> <strong>{left}</strong> of {PLANS.EMPLOYER_FREE.revealsPerMonth} reveals left this month.
                Pro (S${PLANS.EMPLOYER_PRO.priceSgd}/month) reveals everyone.
              </p>
              <form action={upgradePro}><SubmitButton>Upgrade to Pro</SubmitButton></form>
            </>
          )}
          {!pro && demoBilling("pro") && <p className="w-full text-sm text-ink-soft">Demo site: upgrading is instant and free. No payment is taken.</p>}
        </section>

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
        <p className="mb-3 text-sm text-ink-soft" role="status">{rows.length} {rows.length === 1 ? "graduate" : "graduates"} found</p>
        {rows.length === 0 && <Alert kind="info">No graduates match yet. Try a broader search.</Alert>}
        <ul className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => {
            const shown = pro || !!r.revealed;
            return (
              <li key={r.user_id} id={`u-${r.user_id}`} className="card">
                <h2 className="text-lg">{shown ? r.name : `Graduate ${r.user_id.slice(0, 4).toUpperCase()}`}</h2>
                <p className="text-ink-soft">{r.course}, {r.university} ({r.grad_year})</p>
                {r.headline && <p className="mt-2">{r.headline}</p>}
                {r.skills && <p className="mt-2 text-sm"><strong>Skills:</strong> {r.skills}</p>}
                {r.desired_roles && <p className="text-sm"><strong>Looking for:</strong> {r.desired_roles}</p>}
                {shown ? (
                  <a href={`mailto:${r.contact_email}`} className="mt-3 inline-block">{r.contact_email}</a>
                ) : (
                  <form action={reveal} className="mt-3">
                    <input type="hidden" name="userId" value={r.user_id} />
                    <input type="hidden" name="back" value={back} />
                    <SubmitButton variant="secondary">Reveal name and contact<span className="sr-only"> for this graduate</span></SubmitButton>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
