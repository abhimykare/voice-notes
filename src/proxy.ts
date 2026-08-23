import { getSessionCookie } from "better-auth/cookies";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { readMagicLinkConfiguration } from "@/lib/auth/provider-availability";

/**
 * ==> guards the private app shell and hides the email-link entry point when that provider is not configured
 * ==> redirects happen here so the browser receives a real 307 instead of a streamed meta refresh
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === "/magic-link") {
    if (readMagicLinkConfiguration()) {
      return NextResponse.next();
    }

    return NextResponse.redirect(new URL("/sign-in", request.url));
  }

  if (getSessionCookie(request, { cookiePrefix: "memoravoice" })) {
    return NextResponse.next();
  }

  const signInUrl = new URL("/sign-in", request.url);
  signInUrl.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  matcher: ["/app/:path*", "/magic-link"],
};
