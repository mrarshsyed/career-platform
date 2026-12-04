import type { Metadata } from "next";
import { PublicFrame } from "@/components/layout/public-frame";
import { NotFoundState } from "@/components/states/status-state";
import { ButtonLink } from "@/components/ui/button";
import { notFoundContent } from "@/modules/public/not-found-content";

/**
 * Branded root 404 (IMP-042) for every unmatched URL outside the shell areas, inside the
 * public website frame. Next.js serves it with HTTP 404 and adds `noindex`; the robots
 * entry below states it explicitly as well. No error details are shown.
 */
export const metadata: Metadata = {
  title: notFoundContent.title,
  robots: { index: false, follow: false },
};

export default function RootNotFound() {
  return (
    <PublicFrame>
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <NotFoundState
          headingLevel={1}
          title={notFoundContent.title}
          description={notFoundContent.description}
          action={<ButtonLink href="/">{notFoundContent.homeAction}</ButtonLink>}
        />
      </div>
    </PublicFrame>
  );
}
