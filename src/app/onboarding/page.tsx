import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Field, Flash, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { completeOnboarding } from "./actions";

export const metadata = { title: "Set up your profile" };

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser({ allowNotOnboarded: true });
  if (user.onboarded) redirect("/dashboard");
  const sp = await searchParams;
  const year = new Date().getFullYear();
  return (
    <>
      <PageHeader title="Set up your profile" intro={`Singpass confirmed your eligibility (${user.nric_masked}). Tell us a little about your studies.`} />
      <div className="container-gl max-w-2xl py-8">
        <Flash sp={sp} />
        <form action={completeOnboarding} className="card">
          <Field label="Full name" name="name" required autoComplete="name" />
          <Field label="Email address" name="email" type="email" required autoComplete="email" hint="We will send booking confirmations here." />
          <Field label="University or institution" name="university" required placeholder="e.g. Nanyang Technological University" />
          <Field label="Course" name="course" required placeholder="e.g. Computer Engineering" />
          <Field label="Graduation year" name="grad_year" type="number" required min={year - 2} max={year + 1} defaultValue={year} />
          <div className="mb-6 flex gap-3">
            <input id="pdpa" name="pdpa" type="checkbox" required className="mt-1 h-5 w-5" />
            <label htmlFor="pdpa">
              I have read the <Link href="/privacy">privacy statement</Link> and agree to Blank Canvas using my details to run my account.
            </label>
          </div>
          <SubmitButton>Continue</SubmitButton>
        </form>
      </div>
    </>
  );
}
