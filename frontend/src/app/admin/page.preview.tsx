import type { Metadata } from "next";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { adminNavigation } from "@/config/navigation";

export const metadata: Metadata = { title: "Super Admin home" };

export default function SuperAdminHomePreview() {
  return <AreaPlaceholderPage navigation={adminNavigation} segment="" />;
}
