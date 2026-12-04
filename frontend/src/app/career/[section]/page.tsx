import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { AccessProblem } from "@/components/states/access-problem";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface SectionPageProps {
  readonly params: Promise<{ section: string }>;
}

export async function generateMetadata({ params }: SectionPageProps): Promise<Metadata> {
  const { section } = await params;
  return { title: findItem(navigation, section)?.label ?? "Not found" };
}

export default async function CareerSectionPage({ params }: SectionPageProps) {
  const { section } = await params;
  // Access first, so nothing about the area is revealed to callers without access.
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/${section}`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!findItem(navigation, section)) notFound();
  return <AreaPlaceholderPage navigation={navigation} segment={section} />;
}
