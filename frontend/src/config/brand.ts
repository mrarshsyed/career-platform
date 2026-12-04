/**
 * Brand configuration (D-012). The single place to change the platform's identity.
 *
 * TEMPORARY IDENTITY: the commercial name, domain and logo are pending owner
 * decisions. Everything here is a neutral placeholder. Do not hardcode any brand
 * name, color or font elsewhere; read it from this module or from design tokens.
 *
 * This module must stay free of runtime side effects and of imports that are not
 * explicit `.ts` files: the token generator (`scripts/generate-tokens.ts`) loads it
 * directly with Node.js type stripping.
 */

/** 50–950 color scale. Values are sRGB hex so contrast can be computed. */
export type ColorScale = Readonly<Record<string, `#${string}`>>;

export type LogoVariant = "full" | "mark" | "wordmark";

export interface BrandConfig {
  /** "temporary" until the owner approves a permanent identity. */
  readonly status: "temporary" | "approved";
  readonly name: string;
  readonly shortName: string;
  /** Two-letter monogram used by the placeholder mark and favicon. */
  readonly monogram: string;
  readonly tagline: string;
  readonly description: string;
  readonly logo: {
    /** Placeholder mark: monogram on a brand gradient. No permanent logo exists. */
    readonly kind: "placeholder-monogram";
    readonly variants: readonly LogoVariant[];
    /** Gradient stops, as references into the brand palettes below. */
    readonly gradient: readonly [from: BrandColorRef, to: BrandColorRef];
  };
  readonly favicon: { readonly path: string };
  /** Brand palettes. They feed the primitive token layer (D-019). */
  readonly colors: {
    readonly primary: ColorScale;
    readonly secondary: ColorScale;
    readonly ai: ColorScale;
  };
  /** Font registry keys (see `design-system/fonts.ts`). */
  readonly typography: {
    readonly sans: "inter";
    readonly arabic: "noto-sans-arabic";
    readonly mono: "jetbrains-mono";
  };
  readonly domain: {
    /** Permanent production domain. Pending owner decision. */
    readonly productionDomain: string | null;
    /** Used when NEXT_PUBLIC_SITE_URL is not set. */
    readonly developmentUrl: string;
  };
  readonly seo: {
    readonly defaultTitle: string;
    /** `%s` is replaced by the page title. */
    readonly titleTemplate: string;
    readonly locale: string;
    /** Indexing stays off until a permanent brand and production release are approved. */
    readonly allowIndexing: boolean;
  };
  readonly social: {
    readonly openGraphImage: string | null;
    readonly xHandle: string | null;
  };
  /** Prepared for future transactional email branding. Not used yet. */
  readonly email: {
    readonly senderName: string | null;
    readonly replyTo: string | null;
    readonly footerText: string | null;
    readonly logoUrl: string | null;
  };
}

export type BrandPalette = keyof typeof brandColors;
export type BrandColorRef = {
  [P in BrandPalette]: `${P}-${Extract<keyof (typeof brandColors)[P], string>}`;
}[BrandPalette];

/** Brand palettes with literal step keys, so color references are type-checked. */
export const brandColors = {
  // Deep indigo: "intelligence and trust" (design-reference/src/styles/design-tokens.css).
  primary: {
    "50": "#f0f4ff",
    "100": "#e0e7ff",
    "200": "#c7d2fe",
    "300": "#a5b4fc",
    "400": "#818cf8",
    "500": "#6366f1",
    "600": "#4f46e5",
    "700": "#4338ca",
    "800": "#3730a3",
    "900": "#312e81",
    "950": "#1e1b4b",
  },
  // Vibrant purple: "AI and innovation". 950 added for dark surfaces.
  secondary: {
    "50": "#faf5ff",
    "100": "#f3e8ff",
    "200": "#e9d5ff",
    "300": "#d8b4fe",
    "400": "#c084fc",
    "500": "#a855f7",
    "600": "#9333ea",
    "700": "#7e22ce",
    "800": "#6b21a8",
    "900": "#581c87",
    "950": "#3b0764",
  },
  // Electric cyan: "AI intelligence". 800–950 added for dark surfaces.
  ai: {
    "50": "#ecfeff",
    "100": "#cffafe",
    "200": "#a5f3fc",
    "300": "#67e8f9",
    "400": "#22d3ee",
    "500": "#06b6d4",
    "600": "#0891b2",
    "700": "#0e7490",
    "800": "#155e75",
    "900": "#164e63",
    "950": "#083344",
  },
} as const satisfies BrandConfig["colors"];

export const brand: BrandConfig = {
  status: "temporary",
  name: "Career platform",
  shortName: "Career",
  monogram: "CP",
  tagline: "Placeholder tagline (brand pending)",
  description: "Development build of the career platform frontend.",
  logo: {
    kind: "placeholder-monogram",
    variants: ["full", "mark", "wordmark"],
    // Matches the placeholder mark in design-reference (primary-600 → secondary-600).
    gradient: ["primary-600", "secondary-600"],
  },
  favicon: { path: "/brand/icon.svg" },
  colors: brandColors,
  typography: { sans: "inter", arabic: "noto-sans-arabic", mono: "jetbrains-mono" },
  domain: { productionDomain: null, developmentUrl: "http://localhost:3000" },
  seo: {
    defaultTitle: "Career platform",
    titleTemplate: "%s · Career platform",
    locale: "en_GB",
    allowIndexing: false,
  },
  social: { openGraphImage: null, xHandle: null },
  email: { senderName: null, replyTo: null, footerText: null, logoUrl: null },
};
