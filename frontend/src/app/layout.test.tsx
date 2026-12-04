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

  it("takes its title and icon from the temporary brand configuration", async () => {
    const { metadata } = await loadLayout();
    expect(metadata.title).toEqual({
      default: "Career platform (development)",
      template: "%s · Career platform (development)",
    });
    expect(metadata.icons).toEqual({ icon: [{ url: "/brand/icon.svg", type: "image/svg+xml" }] });
  });

  it("declares the document language and validated environment", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
    const { default: RootLayout } = await loadLayout();
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>child</p>
      </RootLayout>,
    );
    expect(html).toMatch(
      /^<html lang="en" dir="ltr" data-app-environment="staging" class="[^"]+">/,
    );
    expect(html).toContain("<p>child</p>");
  });

  it("sets the theme before first paint with an inline head script (D-013)", async () => {
    const { default: RootLayout } = await loadLayout();
    const html = renderToStaticMarkup(
      <RootLayout>
        <p>child</p>
      </RootLayout>,
    );
    const head = html.slice(html.indexOf("<head>"), html.indexOf("</head>"));
    expect(head).toMatch(/<script>\(function\(\)\{try\{.*data-theme.*<\/script>/);
    // No data-theme is rendered on the server: the script decides on the client.
    expect(html).not.toMatch(/<html[^>]*data-theme=/);
  });

  it("cannot be rendered by a production build without NEXT_PUBLIC_APP_ENV", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", undefined);
    vi.stubEnv("NODE_ENV", "production");
    await expect(loadLayout()).rejects.toThrow(/must be set explicitly/);
  });
});
