import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { Flash, PageHeader, TokenCost, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { registerTalk } from "./actions";

export const metadata = { title: "Industry talks" };

type Talk = { id: number; title: string; speaker: string; company: string; starts_at: string; venue: string; capacity: number; cost_tokens: number; description: string; taken: number; mine: number };

export default async function Talks({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const talks = await all<Talk>(
    `SELECT t.*, (SELECT COUNT(*) FROM talk_registrations r WHERE r.talk_id = t.id) AS taken,
            (SELECT COUNT(*) FROM talk_registrations r WHERE r.talk_id = t.id AND r.user_id = ?) AS mine
     FROM talks t WHERE t.starts_at >= ? ORDER BY t.starts_at`,
    [user.id, new Date().toISOString()],
  );
  return (
    <>
      <PageHeader title="Industry talks" intro="Sessions run by people working at our industry partners. Reserve a seat with tokens." />
      <div className="container-gl py-8">
        <Flash sp={sp} />
        {talks.length === 0 && <p className="card text-ink-soft">No upcoming talks. Check back soon.</p>}
        <ul className="space-y-4">
          {talks.map((t) => {
            const left = t.capacity - t.taken;
            return (
              <li key={t.id} className="card grid gap-4 md:grid-cols-[1fr_auto]">
                <div>
                  <p className="text-sm font-semibold text-brand">{fmtDateTime(t.starts_at)} · {t.venue}</p>
                  <h2 className="mt-1">{t.title}</h2>
                  <p className="text-ink-soft">{t.speaker}, {t.company}</p>
                  <p className="mt-2">{t.description}</p>
                </div>
                <div className="flex flex-col items-start gap-2 md:items-end">
                  <TokenCost n={t.cost_tokens} />
                  <span className="text-sm text-ink-soft">{left > 0 ? `${left} seats left` : "Full"}</span>
                  {t.mine ? (
                    <span className="badge bg-ok-light text-ok">You are going</span>
                  ) : left > 0 ? (
                    <form action={registerTalk}>
                      <input type="hidden" name="talkId" value={t.id} />
                      <SubmitButton variant="secondary">Reserve seat<span className="sr-only"> for {t.title}</span></SubmitButton>
                    </form>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
