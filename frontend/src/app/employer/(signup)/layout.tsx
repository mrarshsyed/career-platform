import type { ReactNode } from "react";
import { PublicFrame } from "@/components/layout/public-frame";

/**
 * Public employer pages (LP-6): self-signup and its activation link. Outside the
 * employer workspace, so they need no session; gated per page by the backend switch.
 */
export default function EmployerSignupLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <PublicFrame>{children}</PublicFrame>;
}
