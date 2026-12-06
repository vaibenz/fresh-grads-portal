import { NextResponse } from "next/server";
import { publicJwks } from "@/lib/singpass";

// Singpass fetches our public keys from here to verify client assertions and encrypt ID tokens.
export async function GET() {
  return NextResponse.json(await publicJwks(), { headers: { "Cache-Control": "public, max-age=3600" } });
}
