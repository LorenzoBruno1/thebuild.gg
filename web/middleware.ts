import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// http:// must answer one 301 to https:// (SEO radar). Only Cloudflare's CF-Visitor header says the visitor used http:
// Next sets x-forwarded-proto to http itself, which would loop. Same file as silverpalacebuild, which runs on Workers.
export function middleware(request: NextRequest) {
  if (request.headers.get("cf-visitor")?.includes('"http"')) {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.port = "";
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
