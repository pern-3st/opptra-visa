// Small formatters shared between server + client components.

/** Format an ISO date string like "2026-04-21" → "21 Apr 2026".
 * Returns null for empty / invalid input so callers can hide the label. */
export function formatReviewDate(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
