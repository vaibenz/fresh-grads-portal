import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { mode } from "@/lib/singpass";

export const metadata: Metadata = {
  title: { default: "Blank Canvas", template: "%s | Blank Canvas" },
  description: "Career portal for Singapore Citizen and PR fresh graduates: mentors, resumes, industry talks, a startup community and startup funding.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-SG">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-3">
          Skip to main content
        </a>
        {mode === "mock" && (
          <div className="bg-warn-light text-center text-sm text-ink" role="note">
            <p className="container-gl py-2">
              <strong>Demo site.</strong> Login uses fictional test identities, not real Singpass. Employer demo code: <code>demo-partner-2026</code>
            </p>
          </div>
        )}
        <SiteHeader />
        <main id="main" className="flex-1 pb-16">
          {children}
        </main>
        <footer className="border-t border-line bg-ink text-sm text-white">
          <div className="container-gl grid gap-6 py-10 sm:grid-cols-3">
            <div>
              <p className="font-semibold">Blank Canvas</p>
              <p className="mt-1 text-white/75">Helping Singapore&rsquo;s fresh graduates take their first step.</p>
            </div>
            <ul className="space-y-1">
              <li><Link className="text-white" href="/privacy">Privacy statement</Link></li>
              <li><Link className="text-white" href="/terms">Terms of use</Link></li>
              <li><Link className="text-white" href="/mentors/apply">Become a mentor</Link></li>
              <li><Link className="text-white" href="/partners">For employers</Link></li>
              <li><Link className="text-white" href="/pricing">Pricing</Link></li>
            </ul>
            <p className="text-white/75">
              Blank Canvas is an independent project. It is not a Singapore Government website and is not affiliated with Singpass or GovTech.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
