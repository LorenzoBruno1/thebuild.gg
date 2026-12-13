import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, sameOrigin } from "@/lib/session";

/** Sign out: a POST from our own pages only (a GET link could sign people out from another site). */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  const res = NextResponse.redirect(new URL("/account", req.url), 303);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
