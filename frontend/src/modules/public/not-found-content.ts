/** Owner-approved wording for the root 404 page (IMP-042). */
export const notFoundContent = {
  title: "Page not found",
  description:
    "The page you are looking for may have moved, been removed, or is temporarily unavailable.",
  homeAction: "Back to home",
} as const;

/** Owner-approved wording for the global error fallback (IMP-042). */
export const globalErrorContent = {
  title: "Something went wrong",
  description: "We encountered an unexpected problem. Please try again.",
  retryAction: "Try again",
  homeAction: "Back to home",
} as const;
