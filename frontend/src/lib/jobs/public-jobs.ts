/**
 * Server-side gate for the public job pages (`/jobs`). The backend's
 * PUBLIC_JOBS_ENABLED switch is the single source of truth for the pages and for
 * anonymous reads of `/api/v1/jobs` (off by default in staging and production).
 * Any failure fails closed.
 */
import { backendInternalUrl } from "@/lib/auth/session";

const TIMEOUT_MS = 5000;

export async function arePublicJobsOpen(): Promise<boolean> {
  const base = backendInternalUrl();
  if (!base) return false;
  try {
    const response = await fetch(`${base}/api/v1/jobs/public-status`, {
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
