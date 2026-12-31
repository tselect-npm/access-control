import { describe, expect, it } from 'vitest';

import type { ConditionOperator } from '../../src/constants/condition-operator';
import { isIfExistsModifier } from '../../src/utils/is-if-exists-modifier';

describe('isIfExistsOperator()', () => {
  it('should return true', () => {
    expect(isIfExistsModifier('abcIfExists' as ConditionOperator)).toBe(true);
  });
  it('should return false', () => {
    expect(isIfExistsModifier('abc' as ConditionOperator)).toBe(false);
  });
});
