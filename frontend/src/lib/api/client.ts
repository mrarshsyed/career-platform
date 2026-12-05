/**
 * Browser client for `/api/v1` (same origin; see docs/package-2a/IDENTITY_AND_SESSIONS.md).
 * Sends the session cookie and the CSRF header on every unsafe request, and turns
 * the backend's error envelope into an `ApiError`.
 */

const CSRF_COOKIE = "cp_csrftoken";

export interface ApiErrorBody {
  readonly code: string;
  readonly message: string;
  readonly request_id?: string;
  readonly fields?: Record<string, string[]>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string[]>;
  /** The whole response body, for errors that carry more than the envelope. */
  readonly payload: unknown;

  constructor(status: number, body: ApiErrorBody, payload?: unknown) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.fields = body.fields ?? {};
    this.payload = payload;
  }
}

function readCookie(name: string): string | null {
  const match = document.cookie.split("; ").find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

async function csrfToken(): Promise<string> {
  const existing = readCookie(CSRF_COOKIE);
  if (existing) return existing;
  await fetch("/api/v1/auth/csrf", { credentials: "same-origin", cache: "no-store" });
  const issued = readCookie(CSRF_COOKIE);
  if (!issued)
    throw new ApiError(0, { code: "csrf_failed", message: "Could not start a secure session." });
  return issued;
}

export async function apiRequest<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (method !== "GET") headers["X-CSRFToken"] = await csrfToken();
  if (body !== undefined) headers["content-type"] = "application/json";
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, {
      code: "network_error",
      message: "The service could not be reached. Check your connection and try again.",
    });
  }
  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (data as { error?: ApiErrorBody } | null)?.error;
    throw new ApiError(
      response.status,
      error ?? { code: "server_error", message: "Something went wrong. Try again later." },
      data,
    );
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>("GET", path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>("POST", path, body),
  put: <T>(path: string, body?: unknown) => apiRequest<T>("PUT", path, body),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>("PATCH", path, body),
  delete: (path: string) => apiRequest<undefined>("DELETE", path),
};
