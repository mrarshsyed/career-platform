import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

async function loadLayout() {
  return import("./layout");
}

describe("Root layout", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("asks search engines not to index development builds", async () => {
    const { metadata } = await loadLayout();
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("uses a neutral, unbranded title", async () => {
    const { metadata } = await loadLayout();
    expect(metadata.title).toBe("Career platform (development)");
  });

  it("declares the document language and validated environment", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
    const { default: RootLayout } = await loadLayout();
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>child</p>
      </RootLayout>,
    );
    expect(html).toMatch(/^<html lang="en" data-app-environment="staging">/);
    expect(html).toContain("<p>child</p>");
  });

  it("cannot be rendered by a production build without NEXT_PUBLIC_APP_ENV", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", undefined);
    vi.stubEnv("NODE_ENV", "production");
    await expect(loadLayout()).rejects.toThrow(/must be set explicitly/);
  });
});
