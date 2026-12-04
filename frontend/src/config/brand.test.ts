import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brand } from "./brand";
import { brandTitle, buildRootMetadata, resolveSiteUrl } from "./site";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return entry === "fonts" ? [] : sourceFiles(path);
    return /\.(ts|tsx|css)$/.test(entry) && !entry.endsWith(".test.ts") ? [path] : [];
  });
}

describe("brand configuration (D-012)", () => {
  it("is marked temporary until the owner approves a permanent identity", () => {
    expect(brand.status).toBe("temporary");
    expect(brand.logo.kind).toBe("placeholder-monogram");
    expect(brand.domain.productionDomain).toBeNull();
  });

  it("keeps search indexing disabled", () => {
    expect(brand.seo.allowIndexing).toBe(false);
  });

  it("prepares email branding without configuring it", () => {
    expect(brand.email).toEqual({
      senderName: null,
      replyTo: null,
      footerText: null,
      logoUrl: null,
    });
  });

  it("does not hardcode an undecided brand name anywhere in the source", () => {
    const srcDir = join(import.meta.dirname, "..");
    for (const file of sourceFiles(srcDir)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/buraq/i);
    }
  });
});

describe("site configuration", () => {
  it("falls back to the development URL", () => {
    expect(resolveSiteUrl(undefined).origin).toBe("http://localhost:3000");
    expect(resolveSiteUrl("").origin).toBe("http://localhost:3000");
  });

  it("accepts an absolute https URL", () => {
    expect(resolveSiteUrl("https://staging.example.test").origin).toBe(
      "https://staging.example.test",
    );
  });

  it.each(["not a url", "ftp://example.test", "/relative"])("rejects %j", (raw) => {
    expect(() => resolveSiteUrl(raw)).toThrow(/Invalid NEXT_PUBLIC_SITE_URL/);
  });

  it("labels non-production titles with the environment", () => {
    expect(brandTitle("development")).toBe("Career platform (development)");
    expect(brandTitle("production")).toBe("Career platform");
  });

  it("builds metadata from the brand", () => {
    const metadata = buildRootMetadata("staging", new URL("https://staging.example.test"));
    expect(metadata.title).toEqual({
      default: "Career platform (staging)",
      template: "%s · Career platform (staging)",
    });
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.icons).toEqual({ icon: [{ url: "/brand/icon.svg", type: "image/svg+xml" }] });
    expect(metadata.metadataBase).toEqual(new URL("https://staging.example.test"));
  });
});
