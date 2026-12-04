import { NotFoundState } from "@/components/states/status-state";
import { ButtonLink } from "@/components/ui/button";
import { employerNavigation } from "@/config/navigation";

/** 404 inside the Employer shell. The HTTP status is 404 (Next.js not-found). */
export default function EmployerNotFound() {
  return (
    <NotFoundState
      headingLevel={1}
      action={
        <ButtonLink href={employerNavigation.basePath} variant="outline">
          Back to Employer home
        </ButtonLink>
      }
    />
  );
}
