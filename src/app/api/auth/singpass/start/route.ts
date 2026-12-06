import { NextResponse } from "next/server";
import { authorizationUrl, randomToken } from "@/lib/singpass";
import { setOidcState } from "@/lib/session";

export async function GET(req: Request) {
  const s = { state: randomToken(), nonce: randomToken(), verifier: randomToken() };
  await setOidcState(s);
  return NextResponse.redirect(new URL(await authorizationUrl(s), req.url));
}
