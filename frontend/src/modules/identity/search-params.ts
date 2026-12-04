/** First value of a query parameter, or null. */
export function param(
  params: Record<string, string | string[] | undefined>,
  name: string,
): string | null {
  const raw = params[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value ? value : null;
}
