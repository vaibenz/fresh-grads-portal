import { requireAdmin } from "@/lib/auth";
import { all } from "@/lib/db";
import { dealTerms } from "@/lib/rules";
import { Flash, PageHeader, StatusBadge, fmtDateTime, fmtSgd } from "@/components/ui";
import { decideFunding } from "../actions";

export const metadata = { title: "Funding applications" };

type App = { id: number; founder: string; company_name: string; uen: string | null; stage: string; amount_sgd: number; equity_offered_pct: number; collateral_type: string; collateral_value_sgd: number; pitch: string; use_of_funds: string; status: string; decision_note: string | null; created_at: string };

export default async function FundingAdmin({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const apps = await all<App>(
    "SELECT f.*, u.name AS founder FROM funding_applications f JOIN users u ON u.id = f.user_id ORDER BY CASE WHEN f.status IN ('submitted','under_review') THEN 0 ELSE 1 END, f.id DESC",
  );
  return (
    <>
      <PageHeader title="Funding applications" crumbs={[{ href: "/admin", label: "Admin" }, { href: "/admin/funding", label: "Funding" }]} intro="Investment committee view. Check collateral cover and implied valuation before making an offer." />
      <div className="container-gl space-y-4 py-8">
        <Flash sp={sp} />
        {apps.length === 0 && <p className="card text-ink-soft">No applications yet.</p>}
        {apps.map((a) => {
          const t = dealTerms(a.amount_sgd, a.equity_offered_pct, a.collateral_value_sgd);
          const open = a.status === "submitted" || a.status === "under_review";
          return (
            <article key={a.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2>{a.company_name} <span className="text-base font-normal text-ink-soft">#{a.id}</span></h2>
                  <p className="text-sm text-ink-soft">{a.founder} · {a.stage} · {a.uen ?? "Not yet registered"} · {fmtDateTime(a.created_at)}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                <div><dt className="text-ink-soft">Ask</dt><dd className="font-semibold">{fmtSgd(a.amount_sgd)} for {a.equity_offered_pct}%</dd></div>
                <div><dt className="text-ink-soft">Valuation</dt><dd className="font-semibold">{fmtSgd(t.preMoneyValuation)} pre / {fmtSgd(t.postMoneyValuation)} post</dd></div>
                <div><dt className="text-ink-soft">Collateral</dt><dd className="font-semibold">{a.collateral_type}, {fmtSgd(a.collateral_value_sgd)}</dd></div>
                <div><dt className="text-ink-soft">Cover</dt><dd className={`font-semibold ${t.collateralCoverage >= 1 ? "text-ok" : "text-accent"}`}>{t.collateralCoverage}x</dd></div>
              </dl>
              <details className="mt-4">
                <summary className="cursor-pointer font-semibold text-brand">Pitch and use of funds</summary>
                <p className="mt-2 whitespace-pre-wrap">{a.pitch}</p>
                <p className="mt-2 whitespace-pre-wrap"><strong>Use of funds:</strong> {a.use_of_funds}</p>
              </details>
              {open && (
                <form action={decideFunding} className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-[auto_auto_auto_1fr_auto] sm:items-end">
                  <input type="hidden" name="id" value={a.id} />
                  <div><label className="label text-sm" htmlFor={`s-${a.id}`}>Decision</label>
                    <select id={`s-${a.id}`} name="status" className="input" defaultValue="approved">
                      <option value="under_review">Under review</option><option value="approved">Approve</option><option value="rejected">Reject</option>
                    </select></div>
                  <div><label className="label text-sm" htmlFor={`a-${a.id}`}>Amount (S$)</label><input id={`a-${a.id}`} name="approved_amount_sgd" type="number" defaultValue={a.amount_sgd} className="input w-36" /></div>
                  <div><label className="label text-sm" htmlFor={`e-${a.id}`}>Equity (%)</label><input id={`e-${a.id}`} name="approved_equity_pct" type="number" step="0.5" defaultValue={a.equity_offered_pct} className="input w-28" /></div>
                  <div><label className="label text-sm" htmlFor={`n-${a.id}`}>Note to founder</label><input id={`n-${a.id}`} name="decision_note" className="input" /></div>
                  <button className="btn-primary">Save</button>
                </form>
              )}
              {!open && a.decision_note && <p className="mt-3 text-sm"><strong>Note:</strong> {a.decision_note}</p>}
            </article>
          );
        })}
      </div>
    </>
  );
}
