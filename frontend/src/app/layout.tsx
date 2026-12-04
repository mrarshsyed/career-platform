import type { Metadata } from "next";
import type { ReactNode } from "react";
import { publicEnv } from "@/config/env";
import "./globals.css";

// The commercial product name is not decided, so no brand name is used here.
export const metadata: Metadata = {
  title: "Career platform (development)",
  description: "Development build of the career platform frontend.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // Reading publicEnv here makes every route validate NEXT_PUBLIC_APP_ENV when it is
    // rendered: at build time for static routes, at request time otherwise. A production
    // build without an explicit value therefore fails closed (see config/app-environment.ts).
    <html lang="en" data-app-environment={publicEnv.appEnvironment}>
      <body className="min-h-screen bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
