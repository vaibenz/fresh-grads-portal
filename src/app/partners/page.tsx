import { Field, Flash, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { partnerLogin, subscribe } from "./actions";

export const metadata = { title: "For employers" };

export default async function Partners({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="For employers" intro="Hire Singapore Citizen and PR fresh graduates who have chosen to be discovered. Every candidate is Singpass verified." />
      <div className="container-gl py-8">
        <Flash sp={sp} />
        <div className="grid gap-6 md:grid-cols-2">
          <form action={partnerLogin} className="card">
            <h2 className="mb-4">Partner sign in</h2>
            <Field label="Access code" name="code" type="password" required hint="Issued when your organisation is verified as a partner." autoComplete="off" />
            <SubmitButton>Sign in</SubmitButton>
          </form>
          <form action={subscribe} className="card">
            <h2 className="mb-2">Employer newsletter</h2>
            <p className="mb-4 text-ink-soft">A monthly round up of graduate hiring trends and talent pool statistics. Aggregated figures only, never individual data.</p>
            <Field label="Work email" name="email" type="email" required autoComplete="email" />
            <Field label="Organisation" name="organisation" required autoComplete="organization" />
            <SubmitButton variant="secondary">Subscribe</SubmitButton>
          </form>
        </div>
        <section className="card mt-6">
          <h2>How the talent pool works</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Graduates opt in themselves and can withdraw at any time. Withdrawn profiles disappear immediately.</li>
            <li>You see only what they chose to share: name, studies, headline, skills, roles wanted and a contact email.</li>
            <li>NRIC numbers and Singpass data are never shared.</li>
            <li>Each profile view is logged and visible to the graduate.</li>
            <li>Starter partners reveal 10 graduates a month for free. Pro reveals everyone. <a href="/pricing">See pricing</a>.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
