import { describe, expect, it } from 'vitest';

import { implies } from '../../src';

describe('implies()', () => {
  it('should return true for matching values', () => {
    expect(implies('foo', 'foo')).toBe(true);
  });
  it('should return true for left wild card', () => {
    expect(implies('foo', 'foo')).toBe(true);
  });
  it('should return false for non matching values', () => {
    expect(implies('foo', 'bar')).toBe(false);
  });
  it('should return false for right wild card', () => {
    expect(implies('foo', '*')).toBe(false);
  });
});
