import "server-only";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";

const USER_COOKIE = "gl_session";
const PARTNER_COOKIE = "gl_partner";
const OIDC_COOKIE = "gl_oidc";

function key(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set in production");
  return new TextEncoder().encode(s ?? "dev-only-session-secret-at-least-32-chars!!");
}

export async function sign(payload: JWTPayload, ttl: string): Promise<string> {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(ttl).sign(key());
}

export async function verify<T extends JWTPayload>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  try {
    return (await jwtVerify<T>(token, key(), { algorithms: ["HS256"] })).payload;
  } catch {
    return null;
  }
}

const cookieBase = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

// Sessions are short, like government e-services: 2 hours, re-login via Singpass after.
export async function setUserSession(uid: string) {
  (await cookies()).set(USER_COOKIE, await sign({ uid }, "2h"), { ...cookieBase, maxAge: 7200 });
}
export async function readUserSession() {
  return verify<{ uid: string }>((await cookies()).get(USER_COOKIE)?.value);
}
export async function clearUserSession() {
  (await cookies()).delete(USER_COOKIE);
}

export async function setPartnerSession(pid: number) {
  (await cookies()).set(PARTNER_COOKIE, await sign({ pid }, "8h"), { ...cookieBase, maxAge: 28800 });
}
export async function readPartnerSession() {
  return verify<{ pid: number }>((await cookies()).get(PARTNER_COOKIE)?.value);
}
export async function clearPartnerSession() {
  (await cookies()).delete(PARTNER_COOKIE);
}

/** Short-lived state for the Singpass round trip: state, nonce and PKCE verifier. */
export type OidcState = { state: string; nonce: string; verifier: string };
export async function setOidcState(s: OidcState) {
  (await cookies()).set(OIDC_COOKIE, await sign(s, "10m"), { ...cookieBase, maxAge: 600 });
}
export async function takeOidcState(): Promise<OidcState | null> {
  const jar = await cookies();
  const v = await verify<OidcState>(jar.get(OIDC_COOKIE)?.value);
  jar.delete(OIDC_COOKIE);
  return v;
}
