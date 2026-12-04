import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { findItem } from "@/config/navigation";
import { isPreviewArea, previewNavigation } from "@/design-system/previews/shell-previews";

interface PreviewSectionProps {
  readonly params: Promise<{ area: string; section: string }>;
}

export async function generateMetadata({ params }: PreviewSectionProps): Promise<Metadata> {
  const { area, section } = await params;
  const item = isPreviewArea(area) ? findItem(previewNavigation(area), section) : undefined;
  return { title: item?.label ?? "Not found" };
}

export default async function ShellPreviewSection({ params }: PreviewSectionProps) {
  const { area, section } = await params;
  if (!isPreviewArea(area)) notFound();
  const navigation = previewNavigation(area);
  if (!findItem(navigation, section)) notFound();
  return <AreaPlaceholderPage navigation={navigation} segment={section} />;
}
