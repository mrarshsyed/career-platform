import type { ReactNode } from "react";
import { PublicFrame } from "@/components/layout/public-frame";

/** Public website layout (future apex domain, D-001). Public in every environment. */
export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <PublicFrame>{children}</PublicFrame>;
}
