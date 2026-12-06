import { describe, expect, it } from "vitest";
import { canBuyCommunityPass, dealTerms, isCitizenOrPr, isFreshGrad, isValidNric, maskNric, nricFromSingpassSub, resumesLeftToday, sgDate, sgMonth } from "@/lib/rules";

describe("NRIC", () => {
  it("validates checksums across series", () => {
    for (const ok of ["S1234567D", "T1234567J", "F1234567N", "G1234567X", "S9912345A"]) expect(isValidNric(ok)).toBe(true);
    for (const bad of ["S1234567A", "S123456D", "X1234567D", "", "s1234567z"]) expect(isValidNric(bad)).toBe(false);
  });

  it("only admits S and T series (citizens and PRs)", () => {
    expect(isCitizenOrPr("S1234567D")).toBe(true);
    expect(isCitizenOrPr("T1234567J")).toBe(true);
    expect(isCitizenOrPr("F1234567N")).toBe(false);
    expect(isCitizenOrPr("G1234567X")).toBe(false);
    expect(isCitizenOrPr("S1234567A")).toBe(false);
  });

  it("masks all but the last 3 digits and checksum", () => {
    expect(maskNric("S1234567D")).toBe("S****567D");
  });

  it("parses the Singpass sub claim", () => {
    expect(nricFromSingpassSub("s=S8829314B,u=1c0cee38-3a8f-4f8a-83bc-7a0e4c59d6a9")).toBe("S8829314B");
    expect(nricFromSingpassSub("u=1c0cee38,s=T1234567J")).toBe("T1234567J");
    expect(nricFromSingpassSub("u=only-uuid")).toBeNull();
  });
});

describe("dates in Singapore time", () => {
  it("rolls over at SGT midnight, not UTC", () => {
    expect(sgDate(new Date("2026-12-31T15:59:59Z"))).toBe("2026-12-31");
    expect(sgDate(new Date("2026-12-31T16:00:00Z"))).toBe("2027-01-01");
    expect(sgMonth(new Date("2026-12-31T16:00:00Z"))).toBe("2027-01");
  });
});

describe("eligibility and limits", () => {
  const now = new Date("2026-06-01T04:00:00Z");
  it("accepts graduates from the last 2 years to next year", () => {
    expect(isFreshGrad(2024, now)).toBe(true);
    expect(isFreshGrad(2027, now)).toBe(true);
    expect(isFreshGrad(2023, now)).toBe(false);
    expect(isFreshGrad(2028, now)).toBe(false);
  });

  it("caps resumes at 5 a day", () => {
    expect(resumesLeftToday(0)).toBe(5);
    expect(resumesLeftToday(5)).toBe(0);
    expect(resumesLeftToday(9)).toBe(0);
  });

  it("community pass needs the minimum and one per month", () => {
    expect(canBuyCommunityPass(199, false).ok).toBe(false);
    expect(canBuyCommunityPass(200, false).ok).toBe(true);
    expect(canBuyCommunityPass(1000, true).ok).toBe(false);
  });
});

describe("deal terms", () => {
  it("computes valuation and collateral cover", () => {
    expect(dealTerms(50_000, 10, 25_000)).toEqual({ postMoneyValuation: 500_000, preMoneyValuation: 450_000, collateralCoverage: 0.5 });
  });
  it("rejects nonsense", () => {
    expect(() => dealTerms(0, 10, 0)).toThrow();
    expect(() => dealTerms(1000, 100, 0)).toThrow();
  });
});

import { extendUntil, isActive, mentorPrice, resumeLimit, revealsLeft } from "@/lib/rules";

describe("paid plans", () => {
  const now = new Date("2026-12-06T00:00:00Z");
  it("Plus raises the resume cap and discounts mentors, never below 1 token", () => {
    expect(resumeLimit(false)).toBe(5);
    expect(resumeLimit(true)).toBe(15);
    expect(resumesLeftToday(5, true)).toBe(10);
    expect(mentorPrice(30, false)).toBe(30);
    expect(mentorPrice(30, true)).toBe(24);
    expect(mentorPrice(25, true)).toBe(20);
    expect(mentorPrice(1, true)).toBe(1);
  });
  it("tracks expiry and stacks early renewals", () => {
    expect(isActive(null, now)).toBe(false);
    expect(isActive("2026-12-05T00:00:00Z", now)).toBe(false);
    expect(isActive("2026-12-07T00:00:00Z", now)).toBe(true);
    expect(extendUntil(null, 30, now)).toBe("2027-01-05T00:00:00.000Z");
    expect(extendUntil("2026-12-16T00:00:00Z", 30, now)).toBe("2027-01-15T00:00:00.000Z");
    expect(extendUntil("2026-11-01T00:00:00Z", 30, now)).toBe("2027-01-05T00:00:00.000Z");
  });
  it("limits Starter reveals and leaves Pro unlimited", () => {
    expect(revealsLeft(3, false)).toBe(7);
    expect(revealsLeft(12, false)).toBe(0);
    expect(revealsLeft(500, true)).toBeNull();
  });
});
