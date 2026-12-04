import type { Metadata } from "next";
import type { ReactNode } from "react";
import { publicEnv } from "@/config/env";
import { buildRootMetadata } from "@/config/site";
import { fontVariables } from "@/design-system/fonts";
import { ThemeController } from "@/design-system/theme/theme-controller";
import { themeInitScript } from "@/design-system/theme/theme-config";
import { defaultLocale, directionFor } from "@/design-system/tokens/typography";
import "./globals.css";

// Name, title and icons come from the temporary brand configuration (D-012).
export const metadata: Metadata = buildRootMetadata(publicEnv.appEnvironment, publicEnv.siteUrl);

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // Reading publicEnv here makes every route validate NEXT_PUBLIC_APP_ENV when it is
    // rendered: at build time for static routes, at request time otherwise. A production
    // build without an explicit value therefore fails closed (see config/app-environment.ts).
    //
    // suppressHydrationWarning applies to this element's attributes only: the inline
    // theme script sets data-theme before React hydrates (D-013).
    <html
      lang={defaultLocale}
      dir={directionFor(defaultLocale)}
      data-app-environment={publicEnv.appEnvironment}
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <ThemeController />
        {children}
      </body>
    </html>
  );
}
