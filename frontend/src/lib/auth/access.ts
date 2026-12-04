/**
 * Route-boundary decisions for the protected areas (docs/package-2a/PERMISSIONS.md).
 *
 * Pure functions over the backend's `/me` answer. The backend enforces every rule
 * on every API call; this decides what the server renders, so no protected shell
 * is sent to a caller without access.
 */
import type { Me, SessionState } from "./types";

export type ProtectedArea = "career" | "employer" | "admin";

export type AccessDecision =
  | { readonly kind: "allow"; readonly me: Me }
  | { readonly kind: "sign-in" }
  | { readonly kind: "mfa" }
  | { readonly kind: "denied" }
  | { readonly kind: "unavailable" };

export const AREA_BASE_PATH: Record<ProtectedArea, string> = {
  career: "/career",
  employer: "/employer",
  admin: "/admin",
};

function needsMfa(area: ProtectedArea, me: Me): boolean {
  if (!me.mfa.required || me.mfa.verified) return false;
  if (area === "employer") return me.memberships.length > 0;
  if (area === "admin") return me.platform_role === "platform_admin";
  return false;
}

export function decideAccess(area: ProtectedArea, session: SessionState): AccessDecision {
  if (session.state === "anonymous") return { kind: "sign-in" };
  if (session.state === "unavailable") return { kind: "unavailable" };
  const { me } = session;
  if (me.access[area]) return { kind: "allow", me };
  if (needsMfa(area, me)) return { kind: "mfa" };
  return { kind: "denied" };
}

/**
 * Only same-origin relative paths are accepted as a post-sign-in destination
 * (prevents open redirects such as `//evil.example` or `https://…`).
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  if (/[\u0000-\u001f]/.test(raw)) return null;
  return raw;
}

/** Where to send a user after sign-in or MFA when no valid `next` was given. */
export function homeFor(me: Me): string {
  if (me.access.admin) return AREA_BASE_PATH.admin;
  if (me.access.employer) return AREA_BASE_PATH.employer;
  if (me.access.career) return AREA_BASE_PATH.career;
  if (me.mfa.required && !me.mfa.verified) return "/mfa";
  return "/";
}

/** Destination after sign-in: MFA first when the user is privileged and unverified. */
export function destinationAfterSignIn(me: Me, next: string | null): string {
  if (me.mfa.required && !me.mfa.verified) {
    return next ? `/mfa?next=${encodeURIComponent(next)}` : "/mfa";
  }
  return next ?? homeFor(me);
}
