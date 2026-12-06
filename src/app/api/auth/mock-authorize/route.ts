import { NextResponse } from "next/server";
import { mode, mockIssueCode } from "@/lib/singpass";

// Stands in for Singpass's authorisation server in development. Disabled in live mode.
export async function POST(req: Request) {
  if (mode !== "mock") return new NextResponse("Not found", { status: 404 });
  const form = await req.formData();
  const nric = String(form.get("nric") ?? "");
  const state = String(form.get("state") ?? "");
  const nonce = String(form.get("nonce") ?? "");
  const code = await mockIssueCode(`s=${nric},u=mock-${nric.slice(-4)}`, nonce);
  const to = new URL("/api/auth/singpass/callback", req.url);
  to.searchParams.set("code", code);
  to.searchParams.set("state", state);
  return NextResponse.redirect(to, 303);
}
