// Every tunable number in the token economy lives here, so product
// decisions can change without touching feature code.
export const TOKENS = {
  /** Credited once per Singapore calendar day, on the first visit that day. */
  DAILY_GRANT: 20,
  /** A Startup Community pass costs your entire balance; this is the minimum balance to buy one. */
  COMMUNITY_PASS_MIN: 200,
} as const;

export const LIMITS = {
  /** Resume builds per user per Singapore calendar day. */
  RESUMES_PER_DAY: 5,
  /** A "fresh grad" graduated at most this many years ago... */
  GRAD_YEARS_BACK: 2,
  /** ...or graduates at most this many years from now. */
  GRAD_YEARS_AHEAD: 1,
} as const;

/**
 * Paid plans. Grads stay free; Plus adds perks but never sells tokens, so the
 * Startup Community pass still has to be earned through daily visits.
 */
export const PLANS = {
  PLUS: {
    priceSgd: 5.9,
    days: 30,
    resumesPerDay: 15,
    /** Fraction knocked off mentor session prices. */
    mentorDiscount: 0.2,
  },
  EMPLOYER_FREE: { revealsPerMonth: 10 },
  EMPLOYER_PRO: { priceSgd: 99, days: 30 },
} as const;

export const TIMEZONE = "Asia/Singapore";

/** Bumped whenever the talent pool consent wording changes, so the log records which text was agreed to. */
export const CONSENT_VERSION = "talent-pool-v2";

export const CONSENT_TEXT =
  "I agree that Blank Canvas may show my talent profile (name, university, course, graduation year, headline, skills, desired roles and contact email) to verified employer partners for recruitment purposes. I can withdraw at any time, after which partners can no longer see my profile. My NRIC and Singpass details are never shared.";
