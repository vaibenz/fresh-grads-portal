import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { balance } from "@/lib/tokens";
import { Alert, Field, Flash, PageHeader, TokenCost } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { bookMentor } from "../actions";
import { isPlus } from "@/lib/plans";
import { mentorPrice } from "@/lib/rules";
import Link from "next/link";

type Mentor = { id: number; name: string; former_role: string; industry: string; years_exp: number; bio: string; rate_tokens: number; languages: string };

export default async function MentorPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const m = await one<Mentor>("SELECT * FROM mentors WHERE id = ? AND active = 1", [Number(id)]);
  if (!m) notFound();
  const bal = await balance(user.id);
  const plus = await isPlus(user.id);
  const price = mentorPrice(m.rate_tokens, plus);
  return (
    <>
      <PageHeader title={m.name} intro={m.former_role} crumbs={[{ href: "/mentors", label: "Mentors" }, { href: `/mentors/${m.id}`, label: m.name }]} />
      <div className="container-gl grid gap-6 py-8 md:grid-cols-[1fr_1.2fr]">
        <section className="card">
          <h2>About</h2>
          <p className="mt-2">{m.bio}</p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <dt className="text-ink-soft">Industry</dt><dd>{m.industry}</dd>
            <dt className="text-ink-soft">Experience</dt><dd>{m.years_exp} years</dd>
            <dt className="text-ink-soft">Languages</dt><dd>{m.languages}</dd>
            <dt className="text-ink-soft">Session cost</dt><dd>{plus ? <><TokenCost n={price} /> <s className="text-ink-soft">{m.rate_tokens}</s> <span className="badge bg-ok-light text-ok">Plus</span></> : <TokenCost n={m.rate_tokens} />}</dd>
          </dl>
        </section>
        <section className="card">
          <h2>Request a session</h2>
          <Flash sp={sp} />
          {bal < price && (
            <div className="my-4">
              <Alert kind="warn">You have {bal} tokens. This session needs {price}. Come back tomorrow for more.</Alert>
            </div>
          )}
          <form action={bookMentor} className="mt-4">
            <input type="hidden" name="mentorId" value={m.id} />
            <Field label="What would you like to discuss?" name="topic" rows={4} required hint="For example: reviewing my CV for audit roles, or preparing for a case interview." />
            <Field label="When are you free?" name="preferred_slot" required hint="Suggest two or three time slots." placeholder="Weekday evenings after 7pm, or Saturday mornings" />
            <SubmitButton>Request session for {price} tokens</SubmitButton>
            <p className="mt-3 text-sm text-ink-soft">Tokens are refunded in full if the mentor cannot take your session.{plus ? " As a Plus member your request goes to the front of the queue." : <> <Link href="/plus">Plus</Link> members pay 20% less and get priority.</>}</p>
          </form>
        </section>
      </div>
    </>
  );
}
