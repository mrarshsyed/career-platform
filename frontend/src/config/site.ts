/**
 * Site URL and SEO defaults derived from the brand configuration (D-012).
 */
import type { Metadata } from "next";
import type { AppEnvironment } from "./app-environment";
import { brand } from "./brand";

/** Validates NEXT_PUBLIC_SITE_URL. Unset or empty falls back to the development URL. */
export function resolveSiteUrl(raw: string | undefined): URL {
  if (raw === undefined || raw === "") return new URL(brand.domain.developmentUrl);
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`Invalid NEXT_PUBLIC_SITE_URL "${raw}". Expected an absolute http(s) URL.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`Invalid NEXT_PUBLIC_SITE_URL "${raw}". Expected an absolute http(s) URL.`);
  }
  return url;
}

export function brandTitle(appEnvironment: AppEnvironment): string {
  return appEnvironment === "production"
    ? brand.seo.defaultTitle
    : `${brand.seo.defaultTitle} (${appEnvironment})`;
}

export function buildRootMetadata(appEnvironment: AppEnvironment, siteUrl: URL): Metadata {
  const title = brandTitle(appEnvironment);
  return {
    metadataBase: siteUrl,
    applicationName: brand.name,
    title: {
      default: title,
      template: brand.seo.titleTemplate.replace(brand.seo.defaultTitle, title),
    },
    description: brand.description,
    // Indexing stays off until a permanent brand and production release are approved.
    robots: { index: brand.seo.allowIndexing, follow: brand.seo.allowIndexing },
    icons: { icon: [{ url: brand.favicon.path, type: "image/svg+xml" }] },
    openGraph: {
      siteName: brand.name,
      locale: brand.seo.locale,
      type: "website",
      ...(brand.social.openGraphImage ? { images: [brand.social.openGraphImage] } : {}),
    },
  };
}
