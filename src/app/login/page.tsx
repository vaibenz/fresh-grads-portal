import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { Flash } from "@/components/ui";

export const metadata = { title: "Log in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/dashboard");
  const sp = await searchParams;
  return (
    <div className="container-gl max-w-xl py-12">
      <Flash sp={sp} />
      <div className="card">
        <h1 className="text-2xl">Log in to Blank Canvas</h1>
        <p className="mt-2 text-ink-soft">
          We use Singpass to confirm you are a Singapore Citizen or Permanent Resident. We never store your full NRIC.
        </p>
        <a href="/api/auth/singpass/start" className="mt-6 flex w-full items-center justify-center gap-3 rounded-md bg-[#f4333d] px-4 py-3 text-lg font-semibold text-white no-underline hover:bg-[#d92c35] hover:no-underline">
          Log in with Singpass
        </a>
        <h2 className="mt-8 text-base">Who can use Blank Canvas</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          <li>Singapore Citizens and Permanent Residents</li>
          <li>Graduated in the last 2 years, or graduating within the next year</li>
        </ul>
      </div>
    </div>
  );
}
