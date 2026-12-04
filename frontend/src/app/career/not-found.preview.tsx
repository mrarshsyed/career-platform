import { NotFoundState } from "@/components/states/status-state";
import { ButtonLink } from "@/components/ui/button";
import { candidateNavigation } from "@/config/navigation";

/** 404 inside the Candidate shell. The HTTP status is 404 (Next.js not-found). */
export default function CandidateNotFound() {
  return (
    <NotFoundState
      headingLevel={1}
      action={
        <ButtonLink href={candidateNavigation.basePath} variant="outline">
          Back to Candidate home
        </ButtonLink>
      }
    />
  );
}
