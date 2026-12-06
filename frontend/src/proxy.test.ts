import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

function request(path: string, cookie = false) {
  return new NextRequest(new URL(path, "http://localhost:3000"), {
    headers: cookie ? { cookie: "cp_session=x" } : {},
  });
}

describe("proxy", () => {
  it("lets visitors reach the public employer signup pages (LP-6)", () => {
    for (const path of ["/employer/register", "/employer/activate?uid=a&token=b&signup=c"]) {
      expect(proxy(request(path)).headers.get("location"), path).toBeNull();
    }
  });

  it("still sends visitors to sign-in for the employer workspace", () => {
    for (const path of [
      "/employer",
      "/employer/jobs",
      "/employer/verification",
      "/employer/registered",
    ]) {
      const location = proxy(request(path)).headers.get("location");
      expect(location, path).toContain(`/sign-in?next=${encodeURIComponent(path)}`);
    }
    expect(proxy(request("/employer/jobs", true)).headers.get("location")).toBeNull();
  });
});
