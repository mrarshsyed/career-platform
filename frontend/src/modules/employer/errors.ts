import { ApiError } from "@/lib/api/client";

const MESSAGES: Record<string, string> = {
  throttled: "Too many requests in a short time. Wait a moment and try again.",
  csrf_failed: "Your session expired. Reload the page and try again.",
  network_error: "The service could not be reached. Check your connection and try again.",
  server_error: "Something went wrong on our side. Try again later.",
  stale_revision:
    "This job was changed in another tab or by a colleague. We loaded the latest version: check it and try again.",
  invalid_transition: "This action is no longer possible for this job. Reload the page.",
  permission_denied: "Your role does not allow this action.",
  invalid_request: "Some details need attention.",
  publish_requirements: "Complete the required fields before publishing.",
  not_found: "This job was not found in your organization.",
  no_active_organization: "Select an organization first.",
};

export function messageFor(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? error.message;
  return MESSAGES.server_error ?? "Something went wrong.";
}

export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError)) return {};
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(error.fields)) {
    const first = Array.isArray(value) ? value[0] : undefined;
    if (typeof first === "string") out[name] = first;
  }
  return out;
}
