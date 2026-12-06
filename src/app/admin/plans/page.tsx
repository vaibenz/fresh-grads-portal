import { requireAdmin } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { isActive } from "@/lib/rules";
import { Field, Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { addPartner, setGradPlus, setPartnerPlan } from "../actions";

export const metadata = { title: "Plans and employers" };

export default async function Plans({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const partners = await all<{ id: number; name: string; pro_until: string | null; reveals: number }>(
    "SELECT p.id, p.name, p.pro_until, (SELECT COUNT(*) FROM partner_reveals r WHERE r.partner_id = p.id) AS reveals FROM partners p ORDER BY p.name",
  );
  const plus = await one<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE plus_until > ?", [new Date().toISOString()]);
  const events = await all<{ subject_type: string; plan: string; action: string; source: string; created_at: string }>(
    "SELECT subject_type, plan, action, source, created_at FROM plan_events ORDER BY id DESC LIMIT 15",
  );
  const pros = partners.filter((p) => isActive(p.pro_until)).length;

  return (
    <>
      <PageHeader title="Plans and employers" crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/plans", label: "Plans" }]} intro={`${plus?.n ?? 0} graduates on Plus · ${pros} of ${partners.length} employers on Pro. Use this page to activate plans after a payment link sale.`} />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-2">
        <div className="space-y-6 lg:col-span-2"><Flash sp={sp} /></div>
        <section className="card overflow-x-auto">
          <h2 className="mb-3">Employer partners</h2>
          <table className="table-gl">
            <thead><tr><th>Name</th><th>Plan</th><th>Reveals</th><th></th></tr></thead>
            <tbody>
              {partners.map((p) => {
                const pro = isActive(p.pro_until);
                return (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{pro ? <>Pro until {fmtDateTime(p.pro_until!)}</> : "Starter"}</td>
                    <td>{p.reveals}</td>
                    <td className="whitespace-nowrap">
                      <form action={setPartnerPlan} className="inline">
                        <input type="hidden" name="id" value={p.id} />
                        <button name="action" value="grant" className="text-sm underline">{pro ? "Add 30 days" : "Grant Pro"}</button>
                        {pro && <button name="action" value="cancel" className="ml-2 text-sm underline">Cancel</button>}
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2 className="mb-3">Add an employer partner</h2>
          <form action={addPartner}>
            <Field label="Organisation" name="name" required />
            <Field label="Access code" name="code" type="password" required hint="At least 12 characters. Only a hash is stored, so send it to them privately now." autoComplete="new-password" />
            <SubmitButton>Add partner</SubmitButton>
          </form>
        </section>
        <section className="card">
          <h2 className="mb-3">Graduate Plus</h2>
          <form action={setGradPlus}>
            <Field label="Graduate's email" name="email" type="email" required />
            <div className="flex gap-3">
              <button name="action" value="grant" className="btn-primary">Grant 30 days</button>
              <button name="action" value="cancel" className="btn-secondary">Cancel Plus</button>
            </div>
          </form>
        </section>
        <section className="card">
          <h2 className="mb-3">Recent plan changes</h2>
          <ul className="divide-y divide-line text-sm">
            {events.map((e, i) => (
              <li key={i} className="py-2">{e.subject_type === "user" ? "Graduate" : "Employer"} {e.plan} {e.action} ({e.source})<span className="block text-xs text-ink-soft">{fmtDateTime(e.created_at)}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
