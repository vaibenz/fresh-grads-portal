# Blank Canvas

A career portal for Singapore Citizen and Permanent Resident fresh graduates. Users log in with Singpass, receive free tokens every day, and spend them on mentoring from retirees, industry talks and a startup community. The portal also builds resumes with AI, takes startup funding applications (collateral in exchange for equity), and runs an opt in talent pool for employers.

**Live demo:** https://blank-canvas-sigma.vercel.app (test logins, not real Singpass)

![Home page](docs/home.png)

## Features

| Feature | How it works |
| --- | --- |
| Singpass login | OpenID Connect with PKCE and `private_key_jwt`. Only NRIC holders (S and T series, i.e. Citizens and PRs) get in. FIN holders are refused and nothing about them is stored. |
| Daily tokens | 20 tokens credited on the first visit each Singapore calendar day. Stored in an append only ledger with idempotency keys, so refreshes and parallel requests never double credit. |
| Retiree mentors | Browse mentors, request a session for a token price. Admin confirms, completes or cancels (cancellation refunds automatically). Retirees can apply to become mentors. |
| AI resume builder | Rough notes in, one page ATS friendly resume out, via OpenAI. Hard limit of 5 builds per user per day, enforced inside a database transaction. Falls back to a template when no API key is set. The prompt forbids inventing facts. |
| Industry talks | Partner speakers, seat capacity, token cost per talk. |
| Startup community | Members only forum. A monthly pass costs your entire token balance (minimum 200). |
| Startup funding | Founders request S$5k to S$100k, offer 1% to 49% equity and pledge collateral. The admin view computes pre and post money valuation and collateral cover, and records offers. |
| Talent pool | Graduates opt in with explicit, versioned consent. Employers sign in with an access code and see only opted in profiles. Every view is logged and shown to the graduate. |
| Paid plans | Grads stay free. **Plus** (S$5.90/month) gives 15 resume builds a day, 20% off mentors and priority mentor requests, but never extra tokens, so the community pass is still earned. Employers get **Starter** (free, 10 profile reveals a month) or **Pro** (S$99/month, unlimited). Plan changes are audit logged. |
| Employer newsletter | Admin sends issues to subscribed employers through Resend. Content uses aggregated statistics only, with groups under 5 suppressed. |

## Design standard

Built to the bar of a Singapore public service site without copying government branding:

* WCAG 2.2 AA colour contrast, visible focus rings, skip link, labelled form fields with hints, `role="alert"` errors
* Every form works without JavaScript (server actions with redirects)
* Plain English copy, mobile first layout, print stylesheet for resumes
* Security headers (HSTS, frame denial, nosniff), httpOnly SameSite cookies, 2 hour sessions
* The full NRIC is never stored: only an HMAC with a secret pepper, plus a masked form (`S****567A`) as PDPC advises

The footer states that this is not a government website, since only agencies may use the official masthead.

## Stack and cost (under US$100)

| Item | Choice | Cost |
| --- | --- | --- |
| App | Next.js 15, React 19, TypeScript, Tailwind | Free |
| Hosting | Vercel Hobby | Free (Hobby is for non commercial use; Pro is US$20 a month) |
| Database | SQLite locally, Turso (hosted libSQL) in production | Free tier |
| AI | Google Gemini free tier, or OpenAI `gpt-4o-mini` | Free (Gemini, rate limited) or well under one cent per resume |
| Email | Resend | Free tier |
| Domain | Any `.com` | About US$12 a year |

A US$100 budget covers a domain plus thousands of AI resume builds.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 and click **Log in with Singpass**. In mock mode you pick a test persona:

| Persona | NRIC | Result |
| --- | --- | --- |
| Tan Wei Ming | S9912345A | Graduate |
| Nur Aisyah binte Ismail | T0123456G | Graduate |
| Arjun Menon | S9876543C | Graduate (PR) |
| Portal Administrator | S7712345H | Admin |
| Chen Hao | F2345678T | Refused (FIN holder) |

Employer portal: go to `/partners` and use the access code `demo-partner-2026`.

To turn on AI resumes, copy `.env.example` to `.env.local` and set `GEMINI_API_KEY` (free tier) or `OPENAI_API_KEY`. Keys live only in environment variables and are never committed.

## Tests

```bash
npm test          # unit tests: NRIC checksums, eligibility, SGT day rollover, limits, deal maths
npm run lint      # type check
```

`e2e/flow.py` is a Playwright script that drives the whole product end to end: FIN refusal, onboarding validation, idempotent daily grant, insufficient token handling, mentor booking, the resume daily cap, community gating, funding application and approval, consent opt in, admin refund, partner search and view logging.

```bash
npm run build && npm start -- -p 3100   # in one terminal
python3 e2e/flow.py                     # in another
```

## Deploy (free)

1. Import the repo on [Vercel](https://vercel.com/new).
2. No variables are needed for the demo: the session secret and NRIC pepper are generated once and kept in the database. Add `GEMINI_API_KEY` (free) or `OPENAI_API_KEY` if you want AI resumes.
3. Add the Turso integration from Vercel's Storage tab so data persists. Without it the demo still runs, but data resets whenever the server sleeps.

With `SINGPASS_MODE` unset the site runs in demo mode: a banner says so, logins use the test personas above, and the demo admin and employer code are enabled.

## Taking payments

Set `PLUS_PAYMENT_LINK` and `EMPLOYER_PRO_PAYMENT_LINK` to hosted checkout links (for example Stripe Payment Links, no code needed). Upgrade buttons then go to checkout, and an admin activates the plan at `/admin/plans`. Next step for automation: a payment webhook that calls `grantPlus` / `grantPro`. In demo mode with no links set, upgrades are instant and free and the page says so.

## Going live with Singpass

1. Register a business (you need a UEN) and apply as a Relying Party on the Singpass Developer Portal. Check the current private sector fees there.
2. Generate two EC P-256 key pairs (signing and encryption) and put the private JWKs in `SINGPASS_SIG_PRIVATE_JWK` and `SINGPASS_ENC_PRIVATE_JWK`.
3. Register `https://your-domain/.well-known/jwks.json` as your JWKS URL and `https://your-domain/api/auth/singpass/callback` as the redirect URI.
4. Set `SINGPASS_MODE=live`, `SINGPASS_CLIENT_ID` and `SINGPASS_ISSUER` (staging first). The mock login page then returns 404.

The live path follows the Singpass OIDC spec but has not yet been run against Singpass staging.

## Compliance notes

* **PDPA.** Personal data is not sold. Employers see a graduate only after that graduate opts in, consent text is versioned and logged, and withdrawal takes effect immediately.
* **Funding.** Lending and taking equity are regulated in Singapore (Moneylenders Act, Securities and Futures Act). Decisions in the app are marked as indicative, and the terms state that money moves only through a licensed partner.

## Project structure

```
src/
  app/            pages, server actions and route handlers (one folder per feature)
  components/     shared UI
  lib/
    rules.ts      pure business rules (unit tested)
    config.ts     token prices, limits, consent text
    tokens.ts     ledger, daily grant, atomic spend and refund
    singpass.ts   mock and live OIDC
    resume-ai.ts  OpenAI call with schema validation and template fallback
    db.ts         libSQL client, transactions
    schema.ts     tables
```

## Licence

MIT
