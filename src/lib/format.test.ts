import { describe, expect, it } from 'vitest';
import { formatPrice } from './format';

describe('formatPrice', () => {
  it('formats positive USD amounts by default', () => {
    expect(formatPrice(12.5)).toBe('$12.50');
    expect(formatPrice(0.99)).toBe('$0.99');
    expect(formatPrice(100)).toBe('$100.00');
    expect(formatPrice(1234.56)).toBe('$1,234.56');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
    expect(formatPrice(-0)).toBe('$0.00');
  });

  it('formats amounts in EUR', () => {
    expect(formatPrice(12.5, 'EUR')).toBe('€12.50');
    expect(formatPrice(1234.56, 'EUR')).toBe('€1,234.56');
    expect(formatPrice(0, 'EUR')).toBe('€0.00');
  });

  it('throws RangeError for negative amounts', () => {
    expect(() => formatPrice(-0.01)).toThrow(RangeError);
    expect(() => formatPrice(-1)).toThrow(RangeError);
    expect(() => formatPrice(-100)).toThrow(RangeError);
  });

  it('throws RangeError for non-finite amounts', () => {
    expect(() => formatPrice(Number.NaN)).toThrow(RangeError);
    expect(() => formatPrice(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => formatPrice(Number.NEGATIVE_INFINITY)).toThrow(RangeError);
  });
});
