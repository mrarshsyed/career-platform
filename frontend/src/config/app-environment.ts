/**
 * Pure, side-effect-free validation of the deployment environment label.
 *
 * Shared by `env.ts` (runtime/build-time value) and `next.config.ts`
 * (fail-fast check during `next build`). Keep this module free of
 * top-level evaluation so it can be imported anywhere.
 */

export const APP_ENVIRONMENTS = ["development", "staging", "production"] as const;

export type AppEnvironment = (typeof APP_ENVIRONMENTS)[number];

export function isAppEnvironment(value: string): value is AppEnvironment {
  return (APP_ENVIRONMENTS as readonly string[]).includes(value);
}

/**
 * Resolve `NEXT_PUBLIC_APP_ENV`.
 *
 * - Invalid values always fail.
 * - When the variable is unset or empty, `next dev` and test runs
 *   (NODE_ENV other than "production") fall back to "development".
 * - Production builds (NODE_ENV "production") fail closed: a deployed
 *   staging or production build must state its environment explicitly.
 *   Local production-build testing sets NEXT_PUBLIC_APP_ENV=development,
 *   for example in `.env.local` (copied from `.env.example`).
 */
export function resolveAppEnvironment(
  raw: string | undefined,
  nodeEnv: string | undefined,
): AppEnvironment {
  if (raw === undefined || raw === "") {
    if (nodeEnv === "production") {
      throw new Error(
        "NEXT_PUBLIC_APP_ENV must be set explicitly for production builds " +
          `(one of: ${APP_ENVIRONMENTS.join(", ")}). ` +
          "For local production-build testing set NEXT_PUBLIC_APP_ENV=development, " +
          "for example in .env.local (see .env.example).",
      );
    }
    return "development";
  }
  if (!isAppEnvironment(raw)) {
    throw new Error(
      `Invalid NEXT_PUBLIC_APP_ENV "${raw}". Expected one of: ${APP_ENVIRONMENTS.join(", ")}.`,
    );
  }
  return raw;
}
