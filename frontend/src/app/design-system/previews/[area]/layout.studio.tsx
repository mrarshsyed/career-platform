import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { publicEnv } from "@/config/env";
import { isStudioEnabled } from "@/config/studio";
import { isPreviewArea, PreviewShell } from "@/design-system/previews/shell-previews";

// Explicit types: route types are generated without the development-only extensions.
interface PreviewLayoutProps {
  readonly children: ReactNode;
  readonly params: Promise<{ area: string }>;
}

export const metadata: Metadata = {
  title: { template: "%s · Shell preview", default: "Shell preview" },
  robots: { index: false, follow: false },
};

export default async function ShellPreviewLayout({ children, params }: PreviewLayoutProps) {
  if (!isStudioEnabled(publicEnv.appEnvironment)) notFound();
  const { area } = await params;
  if (!isPreviewArea(area)) notFound();
  return <PreviewShell area={area}>{children}</PreviewShell>;
}
