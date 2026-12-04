/**
 * Server-side gate for the /register page. The backend's PUBLIC_REGISTRATION_ENABLED
 * switch is the single source of truth for both the page and POST /auth/register
 * (closed by default in staging and production). Any failure fails closed.
 */
import { backendInternalUrl } from "./session";

const TIMEOUT_MS = 5000;

export async function isRegistrationOpen(): Promise<boolean> {
  const base = backendInternalUrl();
  if (!base) return false;
  try {
    const response = await fetch(`${base}/api/v1/auth/registration`, {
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
