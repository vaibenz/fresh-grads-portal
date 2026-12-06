import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { dealTerms } from "@/lib/rules";
import { Alert, Field, Flash, PageHeader, StatusBadge, fmtSgd } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { apply, withdraw } from "./actions";
import { COLLATERAL, STAGES } from "@/lib/funding";

export const metadata = { title: "Startup funding" };

type App = { id: number; company_name: string; amount_sgd: number; equity_offered_pct: number; collateral_value_sgd: number; status: string; decision_note: string | null; approved_amount_sgd: number | null; approved_equity_pct: number | null };

export default async function Funding({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const apps = await all<App>("SELECT * FROM funding_applications WHERE user_id = ? ORDER BY id DESC", [user.id]);

  return (
    <>
      <PageHeader title="Startup funding" intro="Early stage funding for graduate founders. You put up collateral, we fund your company and take a minority stake, so we win only when you do." />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Flash sp={sp} />
          <div className="mb-6">
            <Alert kind="warn" title="Pilot programme">
              Funding decisions shown here are not yet binding offers. In Singapore, lending and taking equity are regulated activities, so funds are only disbursed through a licensed lending or fund management partner after due diligence.
            </Alert>
          </div>
          <form action={apply} className="card">
            <h2 className="mb-4">Apply for funding</h2>
            <Field label="Company name" name="company_name" required />
            <Field label="UEN" name="uen" hint="Leave blank if your company is not registered yet." />
            <div className="mb-5">
              <label htmlFor="stage" className="label">Stage</label>
              <select id="stage" name="stage" className="input" required>
                {STAGES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Amount requested (S$)" name="amount_sgd" type="number" min={5000} max={100000} step={500} required hint="S$5,000 to S$100,000" />
              <Field label="Equity offered (%)" name="equity_offered_pct" type="number" min={1} max={49} step="0.5" required hint="1% to 49%. You keep control." />
            </div>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <div className="mb-5">
                <label htmlFor="collateral_type" className="label">Collateral type</label>
                <span className="hint">What you will deposit as security.</span>
                <select id="collateral_type" name="collateral_type" className="input" required>
                  {COLLATERAL.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <Field label="Collateral value (S$)" name="collateral_value_sgd" type="number" min={0} step={100} required hint="Estimated market value." />
            </div>
            <Field label="Your pitch" name="pitch" rows={6} required hint="The problem, your solution, who pays, and why your team. At least 100 characters." />
            <Field label="Use of funds" name="use_of_funds" rows={3} required />
            <div className="mb-6 flex gap-3">
              <input id="declaration" name="declaration" type="checkbox" required className="mt-1 h-5 w-5" />
              <label htmlFor="declaration">I declare that the information above is true and that I am authorised to offer this collateral and equity.</label>
            </div>
            <SubmitButton>Submit application</SubmitButton>
          </form>
        </div>

        <aside className="space-y-4">
          <h2>Your applications</h2>
          {apps.length === 0 && <p className="card text-ink-soft">No applications yet.</p>}
          {apps.map((a) => {
            const t = dealTerms(a.amount_sgd, a.equity_offered_pct, a.collateral_value_sgd);
            return (
              <div key={a.id} className="card">
                <div className="flex items-start justify-between gap-2">
                  <h3>{a.company_name}</h3>
                  <StatusBadge status={a.status} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-1 text-sm">
                  <dt className="text-ink-soft">Requested</dt><dd>{fmtSgd(a.amount_sgd)} for {a.equity_offered_pct}%</dd>
                  <dt className="text-ink-soft">Implied valuation</dt><dd>{fmtSgd(t.postMoneyValuation)} post money</dd>
                  <dt className="text-ink-soft">Collateral cover</dt><dd>{t.collateralCoverage}x</dd>
                  {a.status === "approved" && (
                    <>
                      <dt className="text-ink-soft">Offer</dt>
                      <dd className="font-semibold text-ok">{fmtSgd(a.approved_amount_sgd ?? 0)} for {a.approved_equity_pct}%</dd>
                    </>
                  )}
                </dl>
                {a.decision_note && <p className="mt-3 text-sm"><strong>Committee note:</strong> {a.decision_note}</p>}
                {(a.status === "submitted" || a.status === "under_review") && (
                  <form action={withdraw} className="mt-3">
                    <input type="hidden" name="id" value={a.id} />
                    <button className="text-sm text-accent underline">Withdraw application</button>
                  </form>
                )}
              </div>
            );
          })}
        </aside>
      </div>
    </>
  );
}
