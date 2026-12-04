import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { allItems, findItem, candidateNavigation as navigation } from "@/config/navigation";

// Explicit type instead of the generated PageProps helper: route types are
// generated without the development-only page extensions.
interface SectionPageProps {
  readonly params: Promise<{ section: string }>;
}

// Configured destinations are prerendered. Any other segment calls notFound()
// below: HTTP 404 with the shell's own not-found page.

export function generateStaticParams() {
  return allItems(navigation)
    .filter((item) => item.segment !== "")
    .map((item) => ({ section: item.segment }));
}

export async function generateMetadata({ params }: SectionPageProps): Promise<Metadata> {
  const { section } = await params;
  return { title: findItem(navigation, section)?.label ?? "Not found" };
}

export default async function CandidateSectionPreview({ params }: SectionPageProps) {
  const { section } = await params;
  if (!findItem(navigation, section)) notFound();
  return <AreaPlaceholderPage navigation={navigation} segment={section} />;
}
