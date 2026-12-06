import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { Flash, PageHeader, TokenCost } from "@/components/ui";

export const metadata = { title: "Mentors" };

type Mentor = { id: number; name: string; former_role: string; industry: string; years_exp: number; rate_tokens: number; languages: string };

export default async function Mentors({ searchParams }: { searchParams: Promise<{ industry?: string; error?: string; ok?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const industries = await all<{ industry: string }>("SELECT DISTINCT industry FROM mentors WHERE active = 1 ORDER BY industry");
  const mentors = await all<Mentor>(
    `SELECT id, name, former_role, industry, years_exp, rate_tokens, languages FROM mentors WHERE active = 1 ${sp.industry ? "AND industry = ?" : ""} ORDER BY name`,
    sp.industry ? [sp.industry] : [],
  );
  return (
    <>
      <PageHeader title="Retiree mentors" intro="Experienced leaders who have retired from full time work and want to help the next generation. Each session is about 45 minutes." />
      <div className="container-gl py-8">
        <Flash sp={sp} />
        <form className="mb-6 flex flex-wrap items-end gap-3" role="search">
          <div>
            <label htmlFor="industry" className="label">Industry</label>
            <select id="industry" name="industry" defaultValue={sp.industry ?? ""} className="input">
              <option value="">All industries</option>
              {industries.map((i) => (
                <option key={i.industry}>{i.industry}</option>
              ))}
            </select>
          </div>
          <button className="btn-secondary">Filter</button>
        </form>
        <ul className="grid gap-4 md:grid-cols-2">
          {mentors.map((m) => (
            <li key={m.id} className="card flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg">{m.name}</h2>
                  <p className="text-ink-soft">{m.former_role}</p>
                </div>
                <TokenCost n={m.rate_tokens} />
              </div>
              <p className="mt-3 text-sm text-ink-soft">
                {m.industry} · {m.years_exp} years · {m.languages}
              </p>
              <Link href={`/mentors/${m.id}`} className="btn-secondary mt-4 self-start">
                View and book<span className="sr-only"> {m.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
