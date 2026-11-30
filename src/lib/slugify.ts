/**
 * Turns arbitrary text into a URL-friendly slug: lowercases it, trims surrounding
 * whitespace, collapses runs of non-alphanumeric characters into a single hyphen
 * and strips any leading or trailing hyphens.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^\-+|\-+$/g, '');
}
