import { ApiError } from "@/lib/api/client";
import type { Profile } from "./api";

const MESSAGES: Record<string, string> = {
  throttled: "Too many changes in a short time. Wait a moment and try again.",
  csrf_failed: "Your session expired. Reload the page and try again.",
  network_error: "The service could not be reached. Your last saved changes are kept.",
  server_error: "Something went wrong on our side. Try again later.",
  limit_reached: "You have reached the limit for this section.",
  stale_revision:
    "Your profile was changed on another device or tab. We loaded the latest version: check it and save again.",
  invalid_request: "Some details need attention.",
  invalid_step: "That step is not available. Reload the page.",
};

export function messageFor(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? error.message;
  return MESSAGES.server_error ?? "Something went wrong.";
}

/** Field errors as flat message lists (list fields arrive keyed by item index). */
export function fieldErrors(error: unknown): Record<string, string[]> {
  if (!(error instanceof ApiError)) return {};
  const flat: Record<string, string[]> = {};
  for (const [name, value] of Object.entries(error.fields as Record<string, unknown>)) {
    flat[name] = flatten(value).map((m) =>
      m === "duplicate" ? "You have already added this." : m,
    );
  }
  return flat;
}

function flatten(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (value && typeof value === "object") return Object.values(value).flatMap(flatten);
  return [];
}

/** The current profile carried by a `409 stale_revision` response. */
export function staleProfile(error: unknown): Profile | null {
  if (error instanceof ApiError && error.code === "stale_revision") {
    const payload = error.payload as { profile?: Profile } | null;
    return payload?.profile ?? null;
  }
  return null;
}
