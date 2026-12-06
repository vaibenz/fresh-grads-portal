import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { CONSENT_TEXT } from "@/lib/config";
import { Field, Flash, PageHeader, fmtDateTime } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { saveProfile } from "./actions";

export const metadata = { title: "Talent profile" };

export default async function Profile({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const p = await one<{ opted_in: number; headline: string; skills: string; desired_roles: string; contact_email: string }>("SELECT * FROM talent_profiles WHERE user_id = ?", [user.id]);
  const views = await all<{ name: string; created_at: string }>(
    "SELECT pa.name, v.created_at FROM partner_profile_views v JOIN partners pa ON pa.id = v.partner_id WHERE v.user_id = ? ORDER BY v.id DESC LIMIT 20",
    [user.id],
  );
  return (
    <>
      <PageHeader title="Talent profile" intro="Choose whether verified employers can find you. You are hidden by default, and you can change your mind at any time." />
      <div className="container-gl grid gap-6 py-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <Flash sp={sp} />
          <form action={saveProfile} className="card">
            <p className="mb-4">
              Status:{" "}
              {p?.opted_in ? <span className="badge bg-ok-light text-ok">Visible to employers</span> : <span className="badge bg-canvas text-ink-soft">Hidden</span>}
            </p>
            <Field label="Headline" name="headline" defaultValue={p?.headline} placeholder="Computer Engineering grad, keen on backend and data roles" />
            <Field label="Skills" name="skills" defaultValue={p?.skills} placeholder="Java, Python, SQL" />
            <Field label="Roles you are looking for" name="desired_roles" defaultValue={p?.desired_roles} />
            <Field label="Contact email for employers" name="contact_email" type="email" required defaultValue={p?.contact_email ?? user.email} />
            <fieldset className="mb-6 rounded-md border border-line p-4">
              <legend className="px-1 font-semibold">Consent</legend>
              <div className="flex gap-3">
                <input id="consent" name="consent" type="checkbox" defaultChecked={!!p?.opted_in} className="mt-1 h-5 w-5 shrink-0" />
                <label htmlFor="consent">{CONSENT_TEXT}</label>
              </div>
            </fieldset>
            <SubmitButton>Save</SubmitButton>
          </form>
        </div>
        <aside className="card self-start">
          <h2>Who viewed your profile</h2>
          <p className="mt-1 text-sm text-ink-soft">Every employer view is logged and shown here.</p>
          {views.length === 0 ? (
            <p className="mt-3 text-ink-soft">No views yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {views.map((v, i) => (
                <li key={i} className="py-2">{v.name}<span className="block text-xs text-ink-soft">{fmtDateTime(v.created_at)}</span></li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </>
  );
}
