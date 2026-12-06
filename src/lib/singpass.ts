import "server-only";
import {
  SignJWT,
  calculateJwkThumbprint,
  compactDecrypt,
  createRemoteJWKSet,
  exportJWK,
  importJWK,
  jwtVerify,
  type JWK,
} from "jose";
import { randomBytes, createHash } from "node:crypto";
import { sign, verify } from "./session";

/**
 * Singpass login (OpenID Connect).
 *
 * SINGPASS_MODE=mock (default): a local mock login page with test personas, so the
 *   whole app runs with zero onboarding. Nothing leaves your machine.
 * SINGPASS_MODE=live: real Singpass. Requires onboarding as a Relying Party through the
 *   Singpass Developer Portal (needs a registered business / UEN). Uses authorization code
 *   flow with PKCE, private_key_jwt client authentication, and decrypts the encrypted ID token.
 */
export const mode = (process.env.SINGPASS_MODE ?? "mock") as "mock" | "live";

const b64url = (b: Buffer) => b.toString("base64url");
export const randomToken = () => b64url(randomBytes(32));
export const pkceChallenge = (verifier: string) => b64url(createHash("sha256").update(verifier).digest());

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} must be set when SINGPASS_MODE=live`);
  return v;
}

type Discovery = { issuer: string; authorization_endpoint: string; token_endpoint: string; jwks_uri: string };
let discovery: Promise<Discovery> | null = null;
function discover(): Promise<Discovery> {
  if (!discovery) {
    discovery = fetch(`${env("SINGPASS_ISSUER")}/.well-known/openid-configuration`).then((r) => {
      if (!r.ok) throw new Error(`Singpass discovery failed: ${r.status}`);
      return r.json();
    });
    discovery.catch(() => (discovery = null));
  }
  return discovery;
}

function privateJwk(name: string): JWK {
  return JSON.parse(env(name)) as JWK;
}

/** Public half of our signing and encryption keys, served at /.well-known/jwks.json for Singpass to fetch. */
export async function publicJwks(): Promise<{ keys: JWK[] }> {
  if (mode !== "live") return { keys: [] };
  const out: JWK[] = [];
  for (const [name, use, alg] of [
    ["SINGPASS_SIG_PRIVATE_JWK", "sig", "ES256"],
    ["SINGPASS_ENC_PRIVATE_JWK", "enc", "ECDH-ES+A256KW"],
  ] as const) {
    const jwk = privateJwk(name);
    const pub = await exportJWK(await importJWK(jwk, alg, { extractable: true }));
    delete pub.d;
    out.push({ ...pub, use, alg, kid: jwk.kid ?? (await calculateJwkThumbprint(pub)) });
  }
  return { keys: out };
}

export async function authorizationUrl(p: { state: string; nonce: string; verifier: string }): Promise<string> {
  if (mode === "mock") return `/mock-singpass?state=${encodeURIComponent(p.state)}&nonce=${encodeURIComponent(p.nonce)}`;
  const d = await discover();
  const u = new URL(d.authorization_endpoint);
  u.search = new URLSearchParams({
    response_type: "code",
    client_id: env("SINGPASS_CLIENT_ID"),
    redirect_uri: env("SINGPASS_REDIRECT_URI"),
    scope: "openid",
    state: p.state,
    nonce: p.nonce,
    code_challenge: pkceChallenge(p.verifier),
    code_challenge_method: "S256",
  }).toString();
  return u.toString();
}

/** Mock only: the mock login page signs a short-lived "code" carrying the chosen persona. */
export async function mockIssueCode(sub: string, nonce: string): Promise<string> {
  return sign({ sub, nonce, mock: true }, "2m");
}

/** Exchanges the code and returns the verified Singpass `sub` (e.g. "s=S1234567D,u=..."). */
export async function exchangeCode(code: string, expected: { nonce: string; verifier: string }): Promise<string> {
  if (mode === "mock") {
    const c = await verify<{ sub: string; nonce: string; mock: boolean }>(code);
    if (!c?.mock || c.nonce !== expected.nonce) throw new Error("Invalid mock authorization code");
    return c.sub;
  }

  const d = await discover();
  const clientId = env("SINGPASS_CLIENT_ID");
  const sigJwk = privateJwk("SINGPASS_SIG_PRIVATE_JWK");
  const assertion = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", typ: "JWT", kid: sigJwk.kid })
    .setIssuer(clientId)
    .setSubject(clientId)
    .setAudience(d.issuer)
    .setIssuedAt()
    .setExpirationTime("2m")
    .setJti(randomToken())
    .sign(await importJWK(sigJwk, "ES256"));

  const res = await fetch(d.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=ISO-8859-1" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: env("SINGPASS_REDIRECT_URI"),
      client_id: clientId,
      client_assertion_type: "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
      client_assertion: assertion,
      code_verifier: expected.verifier,
    }),
  });
  if (!res.ok) throw new Error(`Singpass token exchange failed: ${res.status}`);
  let idToken = ((await res.json()) as { id_token: string }).id_token;

  // Singpass encrypts the ID token to our encryption key (JWE, 5 segments), wrapping a signed JWS.
  if (idToken.split(".").length === 5) {
    const encJwk = privateJwk("SINGPASS_ENC_PRIVATE_JWK");
    const { plaintext } = await compactDecrypt(idToken, await importJWK(encJwk, encJwk.alg ?? "ECDH-ES+A256KW"));
    idToken = new TextDecoder().decode(plaintext);
  }
  const { payload } = await jwtVerify(idToken, createRemoteJWKSet(new URL(d.jwks_uri)), {
    issuer: d.issuer,
    audience: clientId,
  });
  if (payload.nonce !== expected.nonce) throw new Error("Nonce mismatch");
  if (typeof payload.sub !== "string") throw new Error("Missing sub");
  return payload.sub;
}
