/**
 * Server-side session lookup for the protected route boundary.
 *
 * Reads only the `cp_session` cookie and asks the backend `/me` on every request
 * (no caching), so suspension, removal and revocation apply on the next request.
 * Any failure to reach the backend fails closed ("unavailable").
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { decideAccess, type AccessDecision, type ProtectedArea } from "./access";
import type { Me, SessionState, Viewer } from "./types";

export const SESSION_COOKIE = "cp_session";
const TIMEOUT_MS = 5000;

/** Backend origin for server-to-server calls. Development falls back to the local server. */
export function backendInternalUrl(): string | null {
  const configured = process.env.BACKEND_INTERNAL_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return process.env.NODE_ENV === "production" ? null : "http://127.0.0.1:8000";
}

/** One backend call per request, shared by the layout and the page. */
export const getSession = cache(async (): Promise<SessionState> => {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!session) return { state: "anonymous" };
  const base = backendInternalUrl();
  if (!base) return { state: "unavailable" };
  try {
    const response = await fetch(`${base}/api/v1/me`, {
      headers: { cookie: `${SESSION_COOKIE}=${session}`, accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 401) return { state: "anonymous" };
    if (!response.ok) return { state: "unavailable" };
    return { state: "authenticated", me: (await response.json()) as Me };
  } catch {
    return { state: "unavailable" };
  }
});

export type GateResult = Exclude<AccessDecision, { kind: "sign-in" } | { kind: "mfa" }>;

/**
 * Enforce access to `area` for the page at `path`. Redirects to sign-in or MFA
 * when that is the next step; otherwise returns "allow", "denied" or "unavailable".
 * Called by both the area layout and each page, because layouts are not re-rendered
 * on client-side navigation between pages.
 */
export async function requireArea(area: ProtectedArea, path: string): Promise<GateResult> {
  const decision = decideAccess(area, await getSession());
  const next = encodeURIComponent(path);
  if (decision.kind === "sign-in") redirect(`/sign-in?next=${next}`);
  if (decision.kind === "mfa") redirect(`/mfa?next=${next}`);
  return decision;
}

export function viewerOf(me: Me): Viewer {
  return { fullName: me.full_name, email: me.email };
}
