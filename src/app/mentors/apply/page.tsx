import { Field, Flash, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { applyAsMentor } from "../actions";

export const metadata = { title: "Become a mentor" };

export default async function Apply({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <PageHeader title="Become a mentor" intro="Retired from full time work? Share what you have learned with Singapore's fresh graduates. Mentors receive an honorarium for every completed session." />
      <div className="container-gl max-w-2xl py-8">
        <Flash sp={sp} />
        <form action={applyAsMentor} className="card">
          <Field label="Full name" name="name" required autoComplete="name" />
          <Field label="Email address" name="email" type="email" required autoComplete="email" />
          <Field label="Last role held" name="former_role" required placeholder="e.g. Director of Operations, port logistics" />
          <Field label="Industry" name="industry" required />
          <Field label="Years of working experience" name="years_exp" type="number" min={10} max={70} required />
          <Field label="Languages you can coach in" name="languages" required placeholder="e.g. English, Mandarin" />
          <Field label="How can you help graduates?" name="bio" rows={5} required />
          <SubmitButton>Submit application</SubmitButton>
        </form>
      </div>
    </>
  );
}
