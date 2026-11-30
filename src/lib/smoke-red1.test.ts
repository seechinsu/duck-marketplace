import { describe, expect, it } from 'vitest';

describe('smoke red test 1', () => {
  it('fails on purpose', () => {
    expect(1 + 1).toBe(3);
  });
});
