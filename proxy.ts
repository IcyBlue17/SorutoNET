import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const BROWSER_COOKIE = "sn_b";
const BROWSER_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Marks real page visits with a long-lived cookie so assets can require it via the WAF. */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  if (!request.cookies.get(BROWSER_COOKIE)) {
    response.cookies.set(BROWSER_COOKIE, "1", {
      path: "/",
      maxAge: BROWSER_COOKIE_MAX_AGE,
      sameSite: "lax",
      httpOnly: true,
      secure: true,
    });
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!api|sentry-tunnel|_next/static|_next/image|default-frame|kira-frames|card-assets|robots\\.txt|sitemap\\.xml|favicon\\.ico|icon\\.png|apple-icon\\.png|manifest\\.webmanifest|opengraph-image|twitter-image|dex\\.webp|.*\\.(?:webp|png|jpe?g|gif|svg|ico|json|woff2?|ttf|otf|mp3|ogg|css|js|map)$).*)",
  ],
};
