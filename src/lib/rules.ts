// Pure business rules. No I/O here, so everything is unit tested in tests/rules.test.ts.
import { LIMITS, TIMEZONE, TOKENS } from "./config";

const ST_TABLE = "JZIHGFEDCBA";
const FG_TABLE = "XWUTRQPNMLK";
const M_TABLE = "KLJNPQRTUWX";
const WEIGHTS = [2, 7, 6, 5, 4, 3, 2];

/** Validates the checksum of a Singapore NRIC/FIN (S, T, F, G, M series). */
export function isValidNric(raw: string): boolean {
  const id = raw.trim().toUpperCase();
  if (!/^[STFGM]\d{7}[A-Z]$/.test(id)) return false;
  const prefix = id[0];
  let sum = WEIGHTS.reduce((acc, w, i) => acc + w * Number(id[i + 1]), 0);
  if (prefix === "T" || prefix === "G") sum += 4;
  if (prefix === "M") sum += 3;
  const r = sum % 11;
  const expected =
    prefix === "S" || prefix === "T" ? ST_TABLE[r] : prefix === "M" ? M_TABLE[10 - r] : FG_TABLE[r];
  return id[8] === expected;
}

/** NRICs (S/T series) are only issued to Singapore Citizens and Permanent Residents. FINs (F/G/M) are foreigners. */
export function isCitizenOrPr(nric: string): boolean {
  const id = nric.trim().toUpperCase();
  return isValidNric(id) && (id[0] === "S" || id[0] === "T");
}

/** PDPC guidance: display at most the last 3 digits and checksum letter. */
export function maskNric(nric: string): string {
  const id = nric.trim().toUpperCase();
  return `${id[0]}****${id.slice(5)}`;
}

/** Extracts the NRIC from a Singpass `sub` claim such as "s=S8829314B,u=1c0cee38-...". */
export function nricFromSingpassSub(sub: string): string | null {
  const m = /(?:^|,)s=([STFGM]\d{7}[A-Z])(?:,|$)/i.exec(sub);
  return m ? m[1].toUpperCase() : null;
}

export function isFreshGrad(gradYear: number, now = new Date()): boolean {
  const year = Number(sgDate(now).slice(0, 4));
  return gradYear >= year - LIMITS.GRAD_YEARS_BACK && gradYear <= year + LIMITS.GRAD_YEARS_AHEAD;
}

/** YYYY-MM-DD in Singapore time. */
export function sgDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** YYYY-MM in Singapore time. */
export function sgMonth(d = new Date()): string {
  return sgDate(d).slice(0, 7);
}

export function canBuyCommunityPass(balance: number, alreadyHasPass: boolean): { ok: boolean; reason?: string } {
  if (alreadyHasPass) return { ok: false, reason: "You already have a pass for this month." };
  if (balance < TOKENS.COMMUNITY_PASS_MIN)
    return { ok: false, reason: `You need at least ${TOKENS.COMMUNITY_PASS_MIN} tokens. You have ${balance}.` };
  return { ok: true };
}

export function resumesLeftToday(builtToday: number): number {
  return Math.max(0, LIMITS.RESUMES_PER_DAY - builtToday);
}

/** Deal maths shown to reviewers on funding applications. */
export function dealTerms(amountSgd: number, equityPct: number, collateralSgd: number) {
  if (amountSgd <= 0 || equityPct <= 0 || equityPct >= 100) throw new Error("Invalid deal terms");
  const postMoney = amountSgd / (equityPct / 100);
  return {
    postMoneyValuation: Math.round(postMoney),
    preMoneyValuation: Math.round(postMoney - amountSgd),
    collateralCoverage: Math.round((collateralSgd / amountSgd) * 100) / 100,
  };
}
