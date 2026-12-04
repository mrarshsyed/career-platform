import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { findItem } from "@/config/navigation";
import { isPreviewArea, previewNavigation } from "@/design-system/previews/shell-previews";

interface PreviewPageProps {
  readonly params: Promise<{ area: string }>;
}

export async function generateMetadata({ params }: PreviewPageProps): Promise<Metadata> {
  const { area } = await params;
  return {
    title: isPreviewArea(area) ? findItem(previewNavigation(area), "")?.label : "Not found",
  };
}

export default async function ShellPreviewHome({ params }: PreviewPageProps) {
  const { area } = await params;
  if (!isPreviewArea(area)) notFound();
  return <AreaPlaceholderPage navigation={previewNavigation(area)} segment="" />;
}
