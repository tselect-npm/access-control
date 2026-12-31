import { describe, expect, it } from 'vitest';

import { anyImplies } from '../../src';

describe('anyImplies()', () => {
  it('should return true for matching value', () => {
    expect(anyImplies(['foo', 'bar'], 'foo')).toBe(true);
  });
  it('should return true for wild card', () => {
    expect(anyImplies(['*', 'bar'], 'foo')).toBe(true);
  });
  it('should return false for no matching value', () => {
    expect(anyImplies(['foo', 'bar'], 'baz')).toBe(false);
  });
});
