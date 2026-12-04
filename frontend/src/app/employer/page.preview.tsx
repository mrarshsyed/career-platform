import type { Metadata } from "next";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { employerNavigation } from "@/config/navigation";

export const metadata: Metadata = { title: "Employer home" };

export default function EmployerHomePreview() {
  return <AreaPlaceholderPage navigation={employerNavigation} segment="" />;
}
