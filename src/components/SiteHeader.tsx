import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { balance, ensureDailyGrant } from "@/lib/tokens";
import { isPlus } from "@/lib/plans";

export function Logo() {
  return (
    <span className="flex items-center gap-2 text-ink no-underline">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#0b4f9c" />
        <path d="M8 22 L14 16 L18 19 L24 11" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="24" cy="11" r="2.5" fill="#f5b400" />
      </svg>
      <span className="text-lg font-bold tracking-tight">
        Blank <span className="text-brand">Canvas</span>
      </span>
    </span>
  );
}

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/mentors", label: "Mentors" },
  { href: "/resume", label: "Resume builder" },
  { href: "/talks", label: "Industry talks" },
  { href: "/community", label: "Startup community" },
  { href: "/funding", label: "Startup funding" },
];

export async function SiteHeader() {
  const user = await currentUser();
  // The layout renders in parallel with the page, so grant here too (idempotent) before reading the balance.
  if (user?.onboarded) await ensureDailyGrant(user.id);
  const bal = user?.onboarded ? await balance(user.id) : null;
  const plus = user?.onboarded ? await isPlus(user.id) : false;
  return (
    <header className="border-b border-line bg-white">
      <div className="container-gl flex flex-wrap items-center justify-between gap-4 py-3">
        <Link href={user ? "/dashboard" : "/"} className="no-underline hover:no-underline" aria-label="Blank Canvas home">
          <Logo />
        </Link>
        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              {bal !== null && (
                <Link href="/dashboard#tokens" className="badge bg-brand-light px-3 py-1 text-sm text-brand-dark no-underline">
                  <span className="sr-only">Token balance:</span> {bal} tokens
                </Link>
              )}
              {user.onboarded ? (
                plus ? (
                  <Link href="/plus" className="badge bg-ink px-3 py-1 text-sm text-white no-underline">Plus</Link>
                ) : (
                  <Link href="/plus" className="hidden text-sm sm:inline">Get Plus</Link>
                )
              ) : null}
              <span className="hidden text-ink-soft sm:inline">{user.name}</span>
              <form action="/api/auth/logout" method="post">
                <button className="btn-secondary px-3 py-1.5 text-sm">Log out</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="btn-primary px-3 py-1.5 text-sm">
              Log in with Singpass
            </Link>
          )}
        </div>
      </div>
      {user?.onboarded ? (
        <nav aria-label="Main" className="border-t border-line">
          <ul className="container-gl flex gap-1 overflow-x-auto py-1 text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="block whitespace-nowrap rounded px-3 py-2 font-medium text-ink no-underline hover:bg-canvas">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/profile" className="block whitespace-nowrap rounded px-3 py-2 font-medium text-ink no-underline hover:bg-canvas">
                Talent profile
              </Link>
            </li>
            {user.role === "admin" && (
              <li>
                <Link href="/admin" className="block whitespace-nowrap rounded px-3 py-2 font-semibold text-accent no-underline hover:bg-canvas">
                  Admin
                </Link>
              </li>
            )}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
