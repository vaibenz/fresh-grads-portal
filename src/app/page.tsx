import Link from "next/link";
import { Flash } from "@/components/ui";
import { LIMITS, TOKENS } from "@/lib/config";

const FEATURES = [
  { title: "Retiree mentors", body: "Book one to one coaching with retired leaders from finance, tech, operations and more. Pay with tokens.", href: "/mentors" },
  { title: "AI resume builder", body: `Turn rough notes into a clean, ATS friendly resume. Up to ${LIMITS.RESUMES_PER_DAY} builds a day, free.`, href: "/resume" },
  { title: "Industry talks", body: "Hear directly from people at hiring companies. Reserve a seat with tokens.", href: "/talks" },
  { title: "Startup community", body: "A members only space for graduate founders. Commit your month's tokens to join.", href: "/community" },
  { title: "Startup funding", body: "Apply for early stage funding backed by collateral, in exchange for a minority stake.", href: "/funding" },
  { title: "Talent pool", body: "Opt in to be discovered by verified employers. You stay in control and can withdraw anytime.", href: "/profile" },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-gl grid gap-10 py-14 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <Flash sp={sp} />
            <p className="badge mb-4 bg-brand-light text-brand-dark">For Singapore Citizen and PR fresh graduates</p>
            <h1 className="text-4xl sm:text-5xl">Your first job, with people who have done it before.</h1>
            <p className="mt-4 max-w-xl text-lg text-ink-soft">
              Mentors, resumes, industry talks and startup support in one place. Log in with Singpass and get {TOKENS.DAILY_GRANT} free tokens every day.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary px-6 py-3 text-lg">Log in with Singpass</Link>
              <Link href="/pricing" className="btn-secondary px-6 py-3 text-lg">Pricing</Link>
            </div>
          </div>
          <div className="card bg-canvas">
            <h2 className="text-base">Your daily tokens</h2>
            <p className="mt-1 text-5xl font-bold text-brand">{TOKENS.DAILY_GRANT}</p>
            <p className="text-ink-soft">tokens credited every day you visit</p>
            <dl className="mt-6 space-y-2 text-sm">
              <div className="flex justify-between border-b border-line pb-2"><dt>Mentor session</dt><dd className="font-semibold">20 to 50 tokens</dd></div>
              <div className="flex justify-between border-b border-line pb-2"><dt>Industry talk</dt><dd className="font-semibold">10 to 25 tokens</dd></div>
              <div className="flex justify-between border-b border-line pb-2"><dt>Startup community (month)</dt><dd className="font-semibold">All your tokens</dd></div>
              <div className="flex justify-between"><dt>Resume builds</dt><dd className="font-semibold">Free, {LIMITS.RESUMES_PER_DAY} a day</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <section id="how" className="container-gl py-14">
        <h2 className="text-2xl">What you can do</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <Link href={f.href} className="card group flex h-full flex-col text-ink no-underline transition hover:border-brand hover:no-underline hover:shadow-md">
                <h3 className="group-hover:text-brand">{f.title}</h3>
                <p className="mt-2 flex-1 text-ink-soft">{f.body}</p>
                <span className="mt-4 text-sm font-semibold text-brand" aria-hidden="true">Open &rsaquo;</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
