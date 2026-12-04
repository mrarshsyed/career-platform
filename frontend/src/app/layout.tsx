import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// The commercial product name is not decided, so no brand name is used here.
export const metadata: Metadata = {
  title: "Career platform (development)",
  description: "Development build of the career platform frontend.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
