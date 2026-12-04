import type { Metadata } from "next";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { candidateNavigation } from "@/config/navigation";

export const metadata: Metadata = { title: "Career Home" };

export default function CandidateHomePreview() {
  return <AreaPlaceholderPage navigation={candidateNavigation} segment="" />;
}
