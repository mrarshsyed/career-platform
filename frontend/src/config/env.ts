/**
 * Typed environment configuration.
 *
 * Only public, non-secret values belong here. NEXT_PUBLIC_ variables are
 * inlined into the browser bundle at build time. Server-only secrets must be
 * read in a separate server-only module when a later milestone needs them.
 *
 * Validation rules live in `app-environment.ts`.
 */

import { resolveAppEnvironment } from "./app-environment";
import { resolveSiteUrl } from "./site";

export { APP_ENVIRONMENTS, type AppEnvironment } from "./app-environment";

export const publicEnv = {
  appEnvironment: resolveAppEnvironment(process.env.NEXT_PUBLIC_APP_ENV, process.env.NODE_ENV),
  /** Canonical origin for metadata. The production domain is not decided yet (D-012). */
  siteUrl: resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL),
} as const;
