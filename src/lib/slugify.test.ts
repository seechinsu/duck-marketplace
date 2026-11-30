import { describe, expect, it } from 'vitest';
import { slugify } from './slugify';

describe('slugify', () => {
  it('lowercases, dot-separates runs of non-alphanumeric characters and trims', () => {
    expect(slugify('  Rubber Duck: Deluxe! ')).toBe('rubber-duck-deluxe');
  });

  it('returns an empty string for empty input', () => {
    expect(slugify('')).toBe('');
  });

  it('leaves already-slugged input unchanged', () => {
    expect(slugify('rubber-duck-deluxe')).toBe('rubber-duck-deluxe');
  });
});
