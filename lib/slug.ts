// Slug helpers: URL segment ⇄ Notion select value.
// "United Kingdom" ⇄ "united-kingdom"

export function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

/**
 * Resolve a slug back to the original name using a set of known options.
 * Returns the matching option name or null if nothing matches.
 */
export function fromSlug(slug: string, options: readonly string[]): string | null {
  const normalised = slug.trim().toLowerCase();
  for (const option of options) {
    if (toSlug(option) === normalised) return option;
  }
  return null;
}
