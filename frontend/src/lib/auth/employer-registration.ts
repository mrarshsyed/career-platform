/**
 * Server-side gate for the /employer/register and /employer/activate pages (LP-6). The
 * backend's PUBLIC_EMPLOYER_REGISTRATION_ENABLED switch is the single source of truth
 * for the pages and the API (off by default in staging and production). Any failure
 * fails closed.
 */
import { backendInternalUrl } from "./session";

const TIMEOUT_MS = 5000;

export async function isEmployerRegistrationOpen(): Promise<boolean> {
  const base = backendInternalUrl();
  if (!base) return false;
  try {
    const response = await fetch(`${base}/api/v1/auth/employer/registration`, {
      headers: { accept: "application/json" },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) return false;
    const body = (await response.json()) as { open?: unknown };
    return body.open === true;
  } catch {
    return false;
  }
}
