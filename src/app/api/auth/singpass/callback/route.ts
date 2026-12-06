import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { exchangeCode } from "@/lib/singpass";
import { setUserSession, takeOidcState } from "@/lib/session";
import { isCitizenOrPr, maskNric, nricFromSingpassSub } from "@/lib/rules";
import { hashNric } from "@/lib/crypto";
import { one, run } from "@/lib/db";
import { mode } from "@/lib/singpass";

function adminNrics(): Set<string> {
  const raw = process.env.ADMIN_NRICS ?? (mode === "mock" ? "S7712345H" : "");
  return new Set(raw.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean));
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fail = (msg: string) => NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, req.url));

  if (url.searchParams.get("error")) return fail("Singpass login was cancelled or did not complete. Please try again.");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const saved = await takeOidcState();
  if (!code || !state || !saved || saved.state !== state) return fail("Your login session expired. Please try again.");

  let nric: string | null;
  try {
    nric = nricFromSingpassSub(await exchangeCode(code, saved));
  } catch (e) {
    console.error("Singpass exchange failed", e);
    return fail("We could not verify your Singpass login. Please try again.");
  }
  if (!nric) return fail("We could not read your identity from Singpass.");

  // Eligibility gate. Nothing about ineligible users is stored.
  if (!isCitizenOrPr(nric)) {
    return fail("Blank Canvas is open to Singapore Citizens and Permanent Residents only. FIN holders are not eligible.");
  }

  const hash = await hashNric(nric);
  const role = adminNrics().has(nric) ? "admin" : "grad";
  let user = await one<{ id: string; onboarded: number }>("SELECT id, onboarded FROM users WHERE nric_hash = ?", [hash]);
  if (!user) {
    const id = randomUUID();
    await run("INSERT INTO users (id, nric_hash, nric_masked, name, role) VALUES (?, ?, ?, '', ?)", [id, hash, maskNric(nric), role]);
    user = { id, onboarded: 0 };
  } else {
    await run("UPDATE users SET role = ? WHERE id = ?", [role, user.id]);
  }

  await setUserSession(user.id);
  return NextResponse.redirect(new URL(user.onboarded ? "/dashboard" : "/onboarding", req.url));
}
