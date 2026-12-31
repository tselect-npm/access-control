import { describe, expect, it } from 'vitest';
import { makeArray } from '../../src/utils/make-array';

describe('makeArray()', () => {
  it('returns an array as is', () => {
    const array = [1, 2];
    expect(makeArray(array)).toBe(array);
  });

  it('spreads a Set', () => {
    expect(makeArray(new Set(['a', 'b']))).toStrictEqual(['a', 'b']);
  });

  it('spreads an arguments object', () => {
    function args(..._: unknown[]) {
      // biome-ignore lint/complexity/noArguments: an arguments object is the input under test
      return arguments;
    }
    expect(makeArray(args(1, 2))).toStrictEqual([1, 2]);
  });

  it('wraps anything else', () => {
    expect(makeArray('a')).toStrictEqual(['a']);
    expect(makeArray(undefined)).toStrictEqual([undefined]);
    expect(makeArray(null)).toStrictEqual([null]);
    expect(makeArray({ a: 1 })).toStrictEqual([{ a: 1 }]);
    expect(makeArray(new Map([[1, 2]]))).toStrictEqual([new Map([[1, 2]])]);
  });
});
