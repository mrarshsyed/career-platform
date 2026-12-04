import { afterEach, describe, expect, it, vi } from "vitest";
import { isRegistrationOpen } from "./registration";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

function respond(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve(new Response(JSON.stringify(body), { status }))),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("isRegistrationOpen", () => {
  it("is open only when the backend says so", async () => {
    respond(200, { open: true });
    expect(await isRegistrationOpen()).toBe(true);
    expect(vi.mocked(fetch)).toHaveBeenCalledWith(
      "http://127.0.0.1:8000/api/v1/auth/registration",
      expect.objectContaining({ cache: "no-store" }),
    );
  });

  it("fails closed", async () => {
    for (const [status, body] of [
      [200, { open: false }],
      [200, { open: "true" }],
      [200, {}],
      [500, { open: true }],
      [404, null],
    ] as const) {
      respond(status, body);
      expect(await isRegistrationOpen()).toBe(false);
    }
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("unreachable"))),
    );
    expect(await isRegistrationOpen()).toBe(false);
  });

  it("is closed in a production build without a backend address", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BACKEND_INTERNAL_URL", "");
    respond(200, { open: true });
    expect(await isRegistrationOpen()).toBe(false);
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });
});
