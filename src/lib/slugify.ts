/**
 * Turns arbitrary text into a URL-friendly slug: lowercases it, trims surrounding
 * whitespace, collapses runs of non-alphanumeric characters into a single underscore
 * and strips any leading or trailing underscores.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}
