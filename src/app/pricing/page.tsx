import Link from "next/link";
import { LIMITS, PLANS } from "@/lib/config";
import { PageHeader } from "@/components/ui";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Pricing" };

function Plan({ name, price, note, perks, cta, highlight }: { name: string; price: string; note: string; perks: string[]; cta: { href: string; label: string }; highlight?: boolean }) {
  return (
    <div className={`card flex flex-col ${highlight ? "border-2 border-brand" : ""}`}>
      <h3>{name}</h3>
      <p className="mt-2 text-3xl font-bold">{price}</p>
      <p className="text-sm text-ink-soft">{note}</p>
      <ul className="mt-4 flex-1 list-disc space-y-1 pl-5 text-sm">
        {perks.map((p) => <li key={p}>{p}</li>)}
      </ul>
      <Link href={cta.href} className={`${highlight ? "btn-primary" : "btn-secondary"} mt-6`}>{cta.label}</Link>
    </div>
  );
}

export default async function Pricing() {
  const user = await currentUser();
  const pct = Math.round(PLANS.PLUS.mentorDiscount * 100);
  return (
    <>
      <PageHeader title="Pricing" intro="Free for graduates. Employers pay for full access to Singpass verified talent." />
      <div className="container-gl space-y-12 py-10">
        <section aria-labelledby="grads">
          <h2 id="grads" className="mb-4">For graduates</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Plan name="Free" price="S$0" note="Forever" cta={user ? { href: "/dashboard", label: "Go to dashboard" } : { href: "/login", label: "Log in with Singpass" }} highlight perks={[
              "20 tokens every day",
              `${LIMITS.RESUMES_PER_DAY} AI resume builds a day`,
              "Retiree mentors, industry talks, startup community",
              "Startup funding applications",
              "Opt in talent pool",
            ]} />
            <Plan name="Plus" price={`S$${PLANS.PLUS.priceSgd.toFixed(2)}`} note="per month, cancel anytime" cta={{ href: "/plus", label: "See Plus" }} perks={[
              "Everything in Free",
              `${PLANS.PLUS.resumesPerDay} AI resume builds a day`,
              `${pct}% off mentor sessions`,
              "Priority mentor requests",
              "Same 20 daily tokens: tokens are never sold",
            ]} />
          </div>
        </section>
        <section aria-labelledby="employers">
          <h2 id="employers" className="mb-4">For employers</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <Plan name="Starter" price="S$0" note="For verified partners" cta={{ href: "/partners", label: "Partner sign in" }} perks={[
              "Search the talent pool by skill, course and year",
              `Reveal ${PLANS.EMPLOYER_FREE.revealsPerMonth} graduates' names and contacts a month`,
              "Monthly hiring newsletter",
            ]} />
            <Plan name="Pro" price={`S$${PLANS.EMPLOYER_PRO.priceSgd}`} note="per month" highlight cta={{ href: "/partners", label: "Upgrade in the partner portal" }} perks={[
              "Everything in Starter",
              "Unlimited reveals: every name and contact visible",
              "One sponsored industry talk a quarter, hosted by us",
            ]} />
          </div>
          <p className="mt-4 text-sm text-ink-soft">Every profile shown is from a graduate who chose to be visible. Graduates can see which employers viewed them.</p>
        </section>
      </div>
    </>
  );
}
