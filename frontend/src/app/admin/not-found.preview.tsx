import { NotFoundState } from "@/components/states/status-state";
import { ButtonLink } from "@/components/ui/button";
import { adminNavigation } from "@/config/navigation";

/** 404 inside the Super Admin shell. The HTTP status is 404 (Next.js not-found). */
export default function SuperAdminNotFound() {
  return (
    <NotFoundState
      headingLevel={1}
      action={
        <ButtonLink href={adminNavigation.basePath} variant="outline">
          Back to Super Admin home
        </ButtonLink>
      }
    />
  );
}
