import { NextResponse } from "next/server";
import { clearUserSession } from "@/lib/session";

export async function POST(req: Request) {
  await clearUserSession();
  return NextResponse.redirect(new URL("/?ok=You+have+logged+out.", req.url), 303);
}
