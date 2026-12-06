import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check only: a request for a protected area without a session cookie
 * is redirected to sign-in, keeping the full path (with its query) as `next`. The
 * authoritative checks are the server route boundary (`requireArea` in each
 * layout and page, which asks the backend) and the backend API itself.
 */
/** Public employer pages (LP-6): self-signup and its activation link need no session. */
const PUBLIC_PATHS = new Set(["/employer/register", "/employer/activate"]);

export function proxy(request: NextRequest) {
  if (request.cookies.has("cp_session")) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname.replace(/\/+$/, ""))) return NextResponse.next();
  const signIn = new URL("/sign-in", request.url);
  signIn.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(signIn);
}

export const config = {
  matcher: [
    "/career",
    "/career/:path*",
    "/employer",
    "/employer/:path*",
    "/admin",
    "/admin/:path*",
  ],
};
