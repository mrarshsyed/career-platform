import { ButtonLink } from "../ui/button";
import { ErrorState, PermissionDeniedState } from "./status-state";
import { PublicFrame } from "../layout/public-frame";

/**
 * Rendered instead of a protected area when the signed-in account has no access
 * ("denied") or the backend could not confirm the session ("unavailable": fail
 * closed). No area navigation or data is rendered.
 */
export function AccessProblem({
  kind,
  framed = true,
}: {
  kind: "denied" | "unavailable";
  /** False when rendered inside an area layout that already has a frame. */
  framed?: boolean;
}) {
  const state =
    kind === "denied" ? (
      <PermissionDeniedState
        headingLevel={1}
        title="You do not have access to this area"
        description="The account you are signed in with cannot use this part of the platform."
        action={
          <>
            <ButtonLink href="/sign-in" variant="outline">
              Sign in with another account
            </ButtonLink>
            <ButtonLink href="/" variant="ghost">
              Go to the home page
            </ButtonLink>
          </>
        }
      />
    ) : (
      <ErrorState
        headingLevel={1}
        title="Service unavailable"
        description="We could not confirm your session right now, so this area is not shown. Try again in a few minutes."
      />
    );
  if (!framed) return state;
  return (
    <PublicFrame>
      <div className="mx-auto max-w-3xl px-4 py-16">{state}</div>
    </PublicFrame>
  );
}
