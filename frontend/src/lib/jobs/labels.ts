/**
 * Display labels for job fields (Package 5A). Shared by the employer, admin and
 * candidate modules; the vocabulary matches the backend choices
 * (docs/package-5a/README.md).
 */

export const EMPLOYMENT_TYPE_LABEL: Record<string, string> = {
  full_time: "Full time",
  part_time: "Part time",
  contract: "Contract",
  internship: "Internship",
};

export const WORKPLACE_TYPE_LABEL: Record<string, string> = {
  onsite: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const SALARY_PERIOD_LABEL: Record<string, string> = {
  annual: "per year",
  monthly: "per month",
};

/** A closing date is stored as an instant; the UI shows and edits the UTC calendar date. */
export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function formatMoney(amount: string, currency: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return `${amount} ${currency}`;
  return `${new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(value)} ${currency}`;
}

export function formatSalary(
  salary: { min: string; max: string | null; currency: string; period: string } | null,
): string | null {
  if (!salary) return null;
  const range = salary.max
    ? `${formatMoney(salary.min, salary.currency)} – ${formatMoney(salary.max, salary.currency)}`
    : `From ${formatMoney(salary.min, salary.currency)}`;
  return `${range} ${SALARY_PERIOD_LABEL[salary.period] ?? ""}`.trim();
}

/** `YYYY-MM-DD` (UTC) of an ISO instant, for a date input. */
export function toDateInput(iso: string | null): string {
  return iso ? new Date(iso).toISOString().slice(0, 10) : "";
}

/** A date input value means "closes at the end of that UTC day". */
export function fromDateInput(value: string): string | null {
  return value ? `${value}T23:59:59Z` : null;
}
