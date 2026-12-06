import { PageHeader } from "@/components/ui";
import { CONSENT_TEXT } from "@/lib/config";

export const metadata = { title: "Privacy statement" };

export default function Privacy() {
  return (
    <>
      <PageHeader title="Privacy statement" intro="How Blank Canvas collects, uses and protects your personal data under Singapore's Personal Data Protection Act 2012 (PDPA)." />
      <div className="container-gl max-w-3xl space-y-6 py-8">
        <section className="card space-y-3">
          <h2>What we collect</h2>
          <p>From Singpass we receive your NRIC only to confirm you are a Singapore Citizen or Permanent Resident. We store a one way keyed hash of it to recognise you next time, plus a masked form (for example S****567A) for display. We never store your full NRIC.</p>
          <p>You give us your name, email, university, course and graduation year, plus anything you write in the resume builder, community, funding applications and your talent profile.</p>
        </section>
        <section className="card space-y-3">
          <h2>How we use it</h2>
          <p>To run your account, process bookings and registrations, build your resumes and assess funding applications. Resume notes are sent to our AI provider (Google Gemini or OpenAI) to generate your resume; your email and phone number are removed before sending. On a provider's free tier, the provider may use this text to improve its services.</p>
        </section>
        <section className="card space-y-3">
          <h2>Sharing with employers</h2>
          <p>We do not sell personal data. Your profile is shown to verified employer partners only if you turn on the talent pool, with this consent:</p>
          <blockquote className="border-l-4 border-brand pl-4 italic">{CONSENT_TEXT}</blockquote>
          <p>You can withdraw at any time from your Talent profile page. Every employer view is logged and shown to you. Our employer newsletter contains aggregated statistics only, with groups smaller than five suppressed.</p>
        </section>
        <section className="card space-y-3">
          <h2>Your rights</h2>
          <p>You may ask to access or correct your data, or to delete your account, by contacting our Data Protection Officer at dpo@blankcanvas.example.</p>
        </section>
      </div>
    </>
  );
}
