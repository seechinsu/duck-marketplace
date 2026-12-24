import { describe, expect, it } from 'vitest';
import { slugify } from './slugify';

describe('slugify', () => {
  it('lowercases, dot-separates runs of non-alphanumeric characters and trims', () => {
    expect(slugify('  Rubber Duck: Deluxe! ')).toBe('rubber.duck.deluxe');
  });

  it('returns an empty string for empty input', () => {
    expect(slugify('')).toBe('');
  });

  it('leaves already-slugged input unchanged', () => {
    expect(slugify('rubber.duck.deluxe')).toBe('rubber.duck.deluxe');
  });

  it('separates a number from the punctuation before it', () => {
    expect(slugify('Rubber Duck #42')).toBe('rubber.duck.42');
  });

  it('returns an empty string when the input is only punctuation and spaces', () => {
    expect(slugify(' !?-- ')).toBe('');
  });
});
