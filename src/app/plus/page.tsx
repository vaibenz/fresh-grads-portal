import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { PLANS, LIMITS } from "@/lib/config";
import { isActive } from "@/lib/rules";
import { demoBilling } from "@/lib/plans";
import { Alert, Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { cancelPlusAction, upgradePlus } from "./actions";

export const metadata = { title: "Blank Canvas Plus" };

export default async function Plus({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const r = await one<{ plus_until: string | null }>("SELECT plus_until FROM users WHERE id = ?", [user.id]);
  const active = isActive(r?.plus_until);
  const pct = Math.round(PLANS.PLUS.mentorDiscount * 100);

  const rows: [string, string, string][] = [
    ["Daily tokens", "20", "20 (same for everyone)"],
    ["Resume builds per day", String(LIMITS.RESUMES_PER_DAY), String(PLANS.PLUS.resumesPerDay)],
    ["Mentor session price", "Full price", `${pct}% off`],
    ["Mentor request queue", "Standard", "Priority"],
    ["Talks, community, funding, talent pool", "Included", "Included"],
  ];

  return (
    <>
      <PageHeader title="Blank Canvas Plus" intro="Everything on Blank Canvas is free. Plus is for when you are job hunting hard and want more resume builds and faster, cheaper mentor time." />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-[1.4fr_1fr]">
        <section className="card overflow-x-auto">
          <Flash sp={sp} />
          <table className="table-gl">
            <caption className="sr-only">Free compared with Plus</caption>
            <thead><tr><th scope="col">Feature</th><th scope="col">Free</th><th scope="col">Plus</th></tr></thead>
            <tbody>
              {rows.map(([f, a, b]) => (
                <tr key={f}><th scope="row" className="font-normal">{f}</th><td>{a}</td><td className="font-semibold">{b}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-sm text-ink-soft">
            Plus never sells tokens. Everyone earns the same 20 a day, so the Startup Community pass stays something you earn, not something you buy.
          </p>
        </section>
        <aside className="card self-start">
          <p className="text-4xl font-bold">S${PLANS.PLUS.priceSgd.toFixed(2)}<span className="text-base font-normal text-ink-soft"> / month</span></p>
          {active ? (
            <>
              <p className="mt-3"><span className="badge bg-ok-light text-ok">Active</span> until {fmtDateTime(r!.plus_until!)}</p>
              <form action={cancelPlusAction} className="mt-4"><SubmitButton variant="secondary">Cancel Plus</SubmitButton></form>
            </>
          ) : (
            <form action={upgradePlus} className="mt-4"><SubmitButton>Get Plus</SubmitButton></form>
          )}
          {demoBilling("plus") && (
            <div className="mt-4"><Alert kind="warn">Demo site: upgrading is instant and free. No payment is taken.</Alert></div>
          )}
        </aside>
      </div>
    </>
  );
}
