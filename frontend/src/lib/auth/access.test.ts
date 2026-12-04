import { describe, expect, it } from "vitest";
import { decideAccess, destinationAfterSignIn, homeFor, safeNextPath } from "./access";
import type { Me } from "./types";

function me(overrides: Partial<Me> = {}): Me {
  return {
    id: "u1",
    email: "a@example.test",
    full_name: "A",
    email_verified: true,
    is_candidate: false,
    platform_role: null,
    mfa: { required: false, enrolled: false, verified: false },
    memberships: [],
    active_organization: null,
    access: { career: false, employer: false, admin: false },
    ...overrides,
  };
}

const membership = {
  id: "m1",
  organization: { id: "o1", name: "Acme", slug: "acme" },
  role: "owner",
  status: "active",
};
const authed = (user: Me) => ({ state: "authenticated" as const, me: user });

describe("decideAccess (docs/package-2a/PERMISSIONS.md)", () => {
  it("sends anonymous callers to sign-in and fails closed when the backend is unavailable", () => {
    for (const area of ["career", "employer", "admin"] as const) {
      expect(decideAccess(area, { state: "anonymous" }).kind).toBe("sign-in");
      expect(decideAccess(area, { state: "unavailable" }).kind).toBe("unavailable");
    }
  });

  it("lets a verified candidate into career only", () => {
    const candidate = me({
      is_candidate: true,
      access: { career: true, employer: false, admin: false },
    });
    expect(decideAccess("career", authed(candidate)).kind).toBe("allow");
    expect(decideAccess("employer", authed(candidate)).kind).toBe("denied");
    expect(decideAccess("admin", authed(candidate)).kind).toBe("denied");
  });

  it("asks an employer member for MFA before the employer area, and denies admin", () => {
    const member = me({
      memberships: [membership],
      mfa: { required: true, enrolled: true, verified: false },
    });
    expect(decideAccess("employer", authed(member)).kind).toBe("mfa");
    expect(decideAccess("admin", authed(member)).kind).toBe("denied");
    expect(decideAccess("career", authed(member)).kind).toBe("denied");
    const verified = me({
      memberships: [membership],
      mfa: { required: true, enrolled: true, verified: true },
      access: { career: false, employer: true, admin: false },
    });
    expect(decideAccess("employer", authed(verified)).kind).toBe("allow");
    expect(decideAccess("admin", authed(verified)).kind).toBe("denied");
  });

  it("denies members whose memberships were all suspended or removed", () => {
    const former = me({ mfa: { required: false, enrolled: true, verified: true } });
    expect(decideAccess("employer", authed(former)).kind).toBe("denied");
  });

  it("requires the explicit platform_admin role plus MFA for admin", () => {
    const admin = me({
      platform_role: "platform_admin",
      mfa: { required: true, enrolled: false, verified: false },
    });
    expect(decideAccess("admin", authed(admin)).kind).toBe("mfa");
    expect(decideAccess("employer", authed(admin)).kind).toBe("denied");
    const verified = me({
      platform_role: "platform_admin",
      mfa: { required: true, enrolled: true, verified: true },
      access: { career: false, employer: false, admin: true },
    });
    expect(decideAccess("admin", authed(verified)).kind).toBe("allow");
  });
});

describe("safeNextPath", () => {
  it("accepts same-origin paths only", () => {
    expect(safeNextPath("/career/grow")).toBe("/career/grow");
    expect(safeNextPath("/employer?x=1")).toBe("/employer?x=1");
    for (const bad of [
      null,
      "",
      "career",
      "//evil.example",
      "https://evil.example",
      "/\\evil",
      "/a\nb",
    ]) {
      expect(safeNextPath(bad)).toBeNull();
    }
  });
});

describe("post sign-in destination", () => {
  it("goes through MFA first for privileged accounts", () => {
    const member = me({
      memberships: [membership],
      mfa: { required: true, enrolled: false, verified: false },
    });
    expect(destinationAfterSignIn(member, "/employer/jobs")).toBe("/mfa?next=%2Femployer%2Fjobs");
    expect(destinationAfterSignIn(member, null)).toBe("/mfa");
  });

  it("uses next or the user's home", () => {
    const candidate = me({ access: { career: true, employer: false, admin: false } });
    expect(destinationAfterSignIn(candidate, "/career/grow")).toBe("/career/grow");
    expect(destinationAfterSignIn(candidate, null)).toBe("/career");
    expect(homeFor(me())).toBe("/");
  });
});
