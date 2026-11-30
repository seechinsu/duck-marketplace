import { describe, expect, it } from 'vitest';
import { slugify } from './slugify';

describe('slugify', () => {
  it('lowercases, underscore-separates runs of non-alphanumeric characters and trims', () => {
    expect(slugify('  Rubber Duck: Deluxe! ')).toBe('rubber_duck_deluxe');
  });

  it('returns an empty string for empty input', () => {
    expect(slugify('')).toBe('');
  });

  it('leaves already-slugged input unchanged', () => {
    expect(slugify('rubber_duck_deluxe')).toBe('rubber_duck_deluxe');
  });
});
