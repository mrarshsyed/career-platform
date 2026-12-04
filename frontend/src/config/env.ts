/**
 * Typed environment configuration.
 *
 * Only public, non-secret values belong here. NEXT_PUBLIC_ variables are
 * inlined into the browser bundle at build time. Server-only secrets must be
 * read in a separate server-only module when a later milestone needs them.
 */

export const APP_ENVIRONMENTS = ["development", "staging", "production"] as const;

export type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

function isAppEnvironment(value: string): value is AppEnvironment {
  return (APP_ENVIRONMENTS as readonly string[]).includes(value);
}

function parseAppEnvironment(raw: string | undefined): AppEnvironment {
  if (raw === undefined || raw === "") {
    return "development";
  }
  if (!isAppEnvironment(raw)) {
    throw new Error(
      `Invalid NEXT_PUBLIC_APP_ENV "${raw}". Expected one of: ${APP_ENVIRONMENTS.join(", ")}.`,
    );
  }
  return raw;
}

export const publicEnv = {
  appEnvironment: parseAppEnvironment(process.env.NEXT_PUBLIC_APP_ENV),
} as const;
