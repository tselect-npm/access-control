import { describe, expect, it } from 'vitest';

import { ConditionModifiersManager } from '../../src';

describe('ConditionModifiersManager', () => {
  const handlersManager = new ConditionModifiersManager();

  describe('#simpleValue()', () => {
    it('should return true', () => {
      expect(handlersManager.simpleValue(() => true, ['foo'], [null])).toBe(true);
    });
    it('should return false', () => {
      expect(handlersManager.simpleValue(() => false, ['foo'], [null])).toBe(false);
    });
    it('should return false if no values', () => {
      expect(handlersManager.simpleValue(() => false, ['foo'], [])).toBe(false);
    });
  });

  describe('#simpleValueIfExists()', () => {
    it('should return true if not exists', () => {
      expect(handlersManager.simpleValueIfExists(() => false, ['foo'], [undefined])).toBe(true);
    });
    it('should return true', () => {
      expect(handlersManager.simpleValueIfExists(() => true, ['foo'], [null])).toBe(true);
    });
    it('should return false', () => {
      expect(handlersManager.simpleValueIfExists(() => false, ['foo'], [null])).toBe(false);
    });
    it('should return true if no values', () => {
      expect(handlersManager.simpleValueIfExists(() => false, ['foo'], [])).toBe(true);
    });
  });

  describe('#forAllValues()', () => {
    it('should return true if all return true', () => {
      expect(handlersManager.forAllValues(() => true, ['foo', 'bar'], ['bar'])).toBe(true);
    });
    it('should return false if all return false', () => {
      expect(handlersManager.forAllValues(() => false, ['foo', 'bar'], ['bar'])).toBe(false);
    });
    it('should return false if one return false', () => {
      expect(handlersManager.forAllValues((a, b) => a === b, ['foo', 'bar', 'baz'], ['bar', 'boz'])).toBe(false);
    });
    it('should return true if no values', () => {
      expect(handlersManager.forAllValues(() => false, ['foo'], [])).toBe(true);
    });
  });

  describe('#forAllValuesIfExists()', () => {
    it('should return true if not exists', () => {
      expect(handlersManager.forAllValuesIfExists(() => false, ['foo'], [undefined])).toBe(true);
    });
    it('should return true if all return true', () => {
      expect(handlersManager.forAllValuesIfExists(() => true, ['foo', 'bar'], ['bar'])).toBe(true);
    });
    it('should return false if all return false', () => {
      expect(handlersManager.forAllValuesIfExists(() => false, ['foo', 'bar'], ['bar'])).toBe(false);
    });
    it('should return false if one return false', () => {
      expect(handlersManager.forAllValuesIfExists((a, b) => a === b, ['foo', 'bar', 'baz'], ['bar', 'boz'])).toBe(
        false,
      );
    });
    it('should return true for a mix of correct and non existing values', () => {
      expect(handlersManager.forAllValuesIfExists((a, b) => a === b, ['foo', 'bar'], ['foo', 'bar', undefined])).toBe(
        true,
      );
    });
    it('should return true if no values', () => {
      expect(handlersManager.forAllValuesIfExists(() => false, ['foo'], [])).toBe(true);
    });
  });

  describe('#forAnyValue()', () => {
    it('should return true if all return true', () => {
      expect(handlersManager.forAnyValue(() => true, ['foo', 'bar'], ['bar'])).toBe(true);
    });
    it('should return false if all return false', () => {
      expect(handlersManager.forAnyValue(() => false, ['foo', 'bar'], ['bar'])).toBe(false);
    });
    it('should return true if one return false', () => {
      expect(handlersManager.forAnyValue((a, b) => a === b, ['foo', 'bar', 'baz'], ['bar', 'boz'])).toBe(true);
    });
    it('should return false if no values', () => {
      expect(handlersManager.forAnyValue(() => false, ['foo'], [])).toBe(false);
    });
  });

  describe('#forAnyValueIfExists()', () => {
    it('should return false if not exists', () => {
      expect(handlersManager.forAnyValueIfExists(() => false, ['foo'], [undefined])).toBe(false);
    });
    it('should return true if all return true', () => {
      expect(handlersManager.forAnyValueIfExists(() => true, ['foo', 'bar'], ['bar'])).toBe(true);
    });
    it('should return false if all return false', () => {
      expect(handlersManager.forAnyValueIfExists(() => false, ['foo', 'bar'], ['bar'])).toBe(false);
    });
    it('should return true if one return false', () => {
      expect(handlersManager.forAnyValueIfExists((a, b) => a === b, ['foo', 'bar', 'baz'], ['bar', 'boz'])).toBe(true);
    });
    it('should return true for a mix of correct and non existing values', () => {
      expect(handlersManager.forAnyValueIfExists((a, b) => a === b, ['foo', 'bar'], [undefined, 'foo', 'boz'])).toBe(
        true,
      );
    });
    it('should return false if no values', () => {
      expect(handlersManager.forAnyValueIfExists(() => false, ['foo'], [])).toBe(false);
    });
  });
});
