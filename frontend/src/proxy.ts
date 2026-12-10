import { NextResponse, type NextRequest } from "next/server";

/**
 * Route guard (ARCHITECTURE §4): pages that need a signed-in user send visitors without the
 * session cookie to /login?next=<path+query>. It only checks that the cookie exists; the
 * backend checks the token and the role on every API call.
 */
export const SESSION_COOKIE = "SHOPFLICK_SESSION";

export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/cart", "/wishlist", "/booking", "/history/:path*", "/admin-panel/:path*"],
};
