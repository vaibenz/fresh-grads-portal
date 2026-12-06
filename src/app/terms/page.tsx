import { PageHeader } from "@/components/ui";
import { LIMITS, PLANS, TOKENS } from "@/lib/config";

export const metadata = { title: "Terms of use" };

export default function Terms() {
  return (
    <>
      <PageHeader title="Terms of use" />
      <div className="container-gl max-w-3xl space-y-6 py-8">
        <section className="card space-y-3">
          <h2>Eligibility</h2>
          <p>Blank Canvas is for Singapore Citizens and Permanent Residents who graduated within the last {LIMITS.GRAD_YEARS_BACK} years or will graduate within {LIMITS.GRAD_YEARS_AHEAD} year.</p>
        </section>
        <section className="card space-y-3">
          <h2>Tokens</h2>
          <p>You receive {TOKENS.DAILY_GRANT} tokens on each day you visit. Tokens have no cash value, cannot be bought, sold or transferred, and may be adjusted if misuse is detected. Tokens spent on a mentor session are refunded if the session is cancelled by us or the mentor.</p>
          <p>A Startup Community pass uses your entire token balance at the time you join (minimum {TOKENS.COMMUNITY_PASS_MIN}) and lasts until the end of that calendar month. It is not refundable.</p>
        </section>
        <section className="card space-y-3">
          <h2>Paid plans</h2>
          <p>Blank Canvas Plus (S${PLANS.PLUS.priceSgd.toFixed(2)} a month) and employer Pro (S${PLANS.EMPLOYER_PRO.priceSgd} a month) run for 30 days from payment and can be cancelled at any time; cancelling ends the plan immediately. Plus does not include extra tokens.</p>
        </section>
        <section className="card space-y-3">
          <h2>Startup funding</h2>
          <p>Funding decisions on this platform are indicative and not binding offers. Any investment or loan is made only through a duly licensed partner, on separate written terms, after due diligence. Collateral is held by that partner, not by Blank Canvas.</p>
        </section>
        <section className="card space-y-3">
          <h2>AI generated content</h2>
          <p>The resume builder uses AI. You are responsible for checking that your resume is accurate before you send it to anyone.</p>
        </section>
      </div>
    </>
  );
}
