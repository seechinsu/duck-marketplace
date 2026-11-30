import { describe, expect, it } from 'vitest';

describe('smoke red test 2', () => {
  it('fails on purpose', () => {
    expect(1 + 1).toBe(3);
  });
});
