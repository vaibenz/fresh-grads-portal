import { notFound } from "next/navigation";
import { mode } from "@/lib/singpass";
import { Alert } from "@/components/ui";

export const metadata = { title: "Mock Singpass (development)" };

const PERSONAS = [
  { nric: "S9912345A", name: "Tan Wei Ming", note: "Singapore Citizen" },
  { nric: "T0123456G", name: "Nur Aisyah binte Ismail", note: "Singapore Citizen" },
  { nric: "S9876543C", name: "Arjun Menon", note: "Permanent Resident" },
  { nric: "S7712345H", name: "Portal Administrator", note: "Admin account (ADMIN_NRICS)" },
  { nric: "F2345678T", name: "Chen Hao", note: "Employment Pass holder (should be refused)" },
];

export default async function MockSingpass({ searchParams }: { searchParams: Promise<{ state?: string; nonce?: string }> }) {
  if (mode !== "mock") notFound();
  const { state = "", nonce = "" } = await searchParams;
  return (
    <div className="container-gl max-w-xl py-10">
      <div className="card">
        <p className="badge mb-3 bg-warn-light text-warn">Development only</p>
        <h1 className="text-2xl">Mock Singpass login</h1>
        <p className="mt-2 text-ink-soft">
          This page stands in for Singpass while the app runs with <code>SINGPASS_MODE=mock</code>. All identities below are fictional test data.
        </p>
        <div className="mt-6 space-y-3">
          {PERSONAS.map((p) => (
            <form key={p.nric} action="/api/auth/mock-authorize" method="post">
              <input type="hidden" name="state" value={state} />
              <input type="hidden" name="nonce" value={nonce} />
              <input type="hidden" name="nric" value={p.nric} />
              <button className="flex w-full items-center justify-between rounded-md border border-line p-4 text-left hover:border-brand hover:bg-brand-light">
                <span>
                  <span className="block font-semibold">{p.name}</span>
                  <span className="text-sm text-ink-soft">{p.note}</span>
                </span>
                <code className="text-sm">{p.nric}</code>
              </button>
            </form>
          ))}
        </div>
        <div className="mt-6">
          <Alert kind="info">In live mode this page returns 404 and users are sent to the real Singpass instead.</Alert>
        </div>
      </div>
    </div>
  );
}
