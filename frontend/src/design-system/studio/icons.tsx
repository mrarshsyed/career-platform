import type { ReactNode } from "react";
import type { AiState } from "../tokens/experience.ts";

const paths: Record<AiState, ReactNode> = {
  generated: <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />,
  inferred: <circle cx="12" cy="12" r="7" strokeDasharray="3 3" fill="none" />,
  verified: <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" />,
  uncertain: (
    <>
      <path d="M9.2 9a3 3 0 1 1 4.3 2.7c-.9.5-1.5 1.1-1.5 2.1V15" fill="none" />
      <circle cx="12" cy="18.5" r="0.6" />
    </>
  ),
  recommendation: <path d="M5 12h13M13 6l6 6-6 6" fill="none" />,
  processing: (
    <>
      <circle cx="6" cy="12" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="18" cy="12" r="1.2" />
    </>
  ),
  "human-review": (
    <>
      <circle cx="12" cy="8" r="3.5" fill="none" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" fill="none" />
    </>
  ),
};

/** Decorative state icons; the adjacent text label carries the meaning. */
export function AiStateIcon({ state }: { state: AiState }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`size-5 shrink-0 ${state === "recommendation" ? "rtl:-scale-x-100" : ""}`}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[state]}
    </svg>
  );
}
