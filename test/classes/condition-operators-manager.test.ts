import { describe, expect, it } from 'vitest';

import { ConditionOperatorsManager } from '../../src';
import { InvalidConditionValueError } from '../../src/classes/errors/invalid-condition-value';
import { InvalidEnvironmentValueError } from '../../src/classes/errors/invalid-enviroment-value';

describe('ConditionOperatorsManager', () => {
  const handlersManager = new ConditionOperatorsManager();

  describe('#stringEquals()', () => {
    it('should throw if env value is not a string', () => {
      expect(() => {
        handlersManager.stringEquals('34', 34);
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return true if values match', () => {
      expect(handlersManager.stringEquals('foo', 'foo')).toBe(true);
    });
    it('should return false if values differ', () => {
      expect(handlersManager.stringEquals('foo', 'bar')).toBe(false);
    });
  });
  describe('#stringNotEquals()', () => {
    it('should throw if env value is not a string', () => {
      expect(() => {
        handlersManager.stringNotEquals('34', 34);
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return true if values differ', () => {
      expect(handlersManager.stringNotEquals('foo', 'bar')).toBe(true);
    });
    it('should return false if values match', () => {
      expect(handlersManager.stringNotEquals('foo', 'foo')).toBe(false);
    });
  });
  describe('#stringImplies()', () => {
    it('should throw if env value is not a string', () => {
      expect(() => {
        handlersManager.stringImplies('34', 34);
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return true if values match', () => {
      expect(handlersManager.stringImplies('foo.*', 'foo.bar')).toBe(true);
    });
    it('should return false if values differ', () => {
      expect(handlersManager.stringImplies('foo.bar', 'foo.baz')).toBe(false);
    });
  });
  describe('#stringNotImplies()', () => {
    it('should throw if env value is not a string', () => {
      expect(() => {
        handlersManager.stringNotImplies('34', 34);
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return true if values match', () => {
      expect(handlersManager.stringNotImplies('foo.*', 'foo.bar')).toBe(false);
    });
    it('should return false if values differ', () => {
      expect(handlersManager.stringNotImplies('foo.bar', 'foo.baz')).toBe(true);
    });
  });
  describe('#numberEquals()', () => {
    it('should throw if env value is not a number', () => {
      expect(() => {
        handlersManager.numberEquals('3', '3');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return true if values match', () => {
      expect(handlersManager.numberEquals('3', 3)).toBe(true);
    });
    it('should return false if values differ', () => {
      expect(handlersManager.numberEquals('3', 4)).toBe(false);
    });
    it('should throw if condition value is not a number', () => {
      expect(() => {
        handlersManager.numberEquals('12rwe', 12);
      }).toThrow(InvalidConditionValueError);
    });
  });
  describe('#numberNotEquals()', () => {
    it('should throw if env value is not a number', () => {
      expect(() => {
        handlersManager.numberNotEquals('3', '3');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return false if values match', () => {
      expect(handlersManager.numberNotEquals('3', 3)).toBe(false);
    });
    it('should return true if values differ', () => {
      expect(handlersManager.numberNotEquals('3', 4)).toBe(true);
    });
    it('should throw if condition value is not a number', () => {
      expect(() => {
        handlersManager.numberNotEquals('12rwe', 12);
      }).toThrow(InvalidConditionValueError);
    });
  });
  describe('#numberGreaterThan()', () => {
    it('should throw if env value is not a number', () => {
      expect(() => {
        handlersManager.numberGreaterThan('3', '3');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a number', () => {
      expect(() => {
        handlersManager.numberGreaterThan('12rwe', 12);
      }).toThrow(InvalidConditionValueError);
    });
    it('should return false if lower', () => {
      expect(handlersManager.numberGreaterThan('23', 12)).toBe(false);
    });
    it('should return true if greater', () => {
      expect(handlersManager.numberGreaterThan('23', 28)).toBe(true);
    });
  });
  describe('#numberGreaterThanEquals()', () => {
    it('should throw if env value is not a number', () => {
      expect(() => {
        handlersManager.numberGreaterThanEquals('3', '3');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a number', () => {
      expect(() => {
        handlersManager.numberGreaterThanEquals('12rwe', 12);
      }).toThrow(InvalidConditionValueError);
    });
    it('should return false if lower', () => {
      expect(handlersManager.numberGreaterThanEquals('23', 12)).toBe(false);
    });
    it('should return true if greater', () => {
      expect(handlersManager.numberGreaterThanEquals('23', 28)).toBe(true);
    });
    it('should return true if equal', () => {
      expect(handlersManager.numberGreaterThanEquals('23', 23)).toBe(true);
    });
  });
  describe('#numberLowerThan()', () => {
    it('should throw if env value is not a number', () => {
      expect(() => {
        handlersManager.numberLowerThan('3', '3');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a number', () => {
      expect(() => {
        handlersManager.numberLowerThan('12rwe', 12);
      }).toThrow(InvalidConditionValueError);
    });
    it('should return true if lower', () => {
      expect(handlersManager.numberLowerThan('23', 12)).toBe(true);
    });
    it('should return false if greater', () => {
      expect(handlersManager.numberLowerThan('23', 28)).toBe(false);
    });
  });
  describe('#numberLowerThanEquals()', () => {
    it('should throw if env value is not a number', () => {
      expect(() => {
        handlersManager.numberLowerThanEquals('3', '3');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a number', () => {
      expect(() => {
        handlersManager.numberLowerThanEquals('12rwe', 12);
      }).toThrow(InvalidConditionValueError);
    });
    it('should return true if lower', () => {
      expect(handlersManager.numberLowerThanEquals('23', 12)).toBe(true);
    });
    it('should return false if greater', () => {
      expect(handlersManager.numberLowerThanEquals('23', 28)).toBe(false);
    });
    it('should return true if equal', () => {
      expect(handlersManager.numberLowerThanEquals('23', 23)).toBe(true);
    });
  });
  describe('#bool()', () => {
    it('should throw if env value is not a boolean', () => {
      expect(() => {
        handlersManager.bool('true', 23);
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a boolean', () => {
      expect(() => {
        handlersManager.bool('trues', true);
      }).toThrow(InvalidConditionValueError);
    });
    it('should return true if values match (true)', () => {
      expect(handlersManager.bool('true', true)).toBe(true);
    });
    it('should return false if values differ (true)', () => {
      expect(handlersManager.bool('true', false)).toBe(false);
    });
    it('should return true if values match (false)', () => {
      expect(handlersManager.bool('false', false)).toBe(true);
    });
    it('should return false if values differ (false)', () => {
      expect(handlersManager.bool('false', true)).toBe(false);
    });
  });
  describe('#null()', () => {
    it('should throw if condition value is not a boolean', () => {
      expect(() => {
        handlersManager.null('trues', true);
      }).toThrow(InvalidConditionValueError);
    });
    it('should return true if values match (true - null)', () => {
      expect(handlersManager.null('true', null)).toBe(true);
    });
    it('should return false if values differ (true - not null)', () => {
      expect(handlersManager.null('true', true)).toBe(false);
    });
    it('should return true if values match (false - null)', () => {
      expect(handlersManager.null('false', true)).toBe(true);
    });
    it('should return false if values differ (false - not null)', () => {
      expect(handlersManager.null('false', null)).toBe(false);
    });
  });
  describe('#dateEquals()', () => {
    const now = new Date();
    const other = new Date(now.getTime() + 1);

    it('should throw if env value is not a date', () => {
      expect(() => {
        handlersManager.dateEquals(now.toISOString(), 'foo');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a date', () => {
      expect(() => {
        handlersManager.dateEquals('foo', now.toISOString());
      }).toThrow(InvalidConditionValueError);
    });
    it('should throw if env value is date but NaN', () => {
      expect(() => {
        handlersManager.dateEquals(now.toISOString(), new Date('abc'));
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return true is values match (timestamp)', () => {
      expect(handlersManager.dateEquals(now.toISOString(), now.getTime())).toBe(true);
    });
    it('should return true is values match (date)', () => {
      expect(handlersManager.dateEquals(now.toISOString(), now)).toBe(true);
    });
    it('should return true is values match (iso)', () => {
      expect(handlersManager.dateEquals(now.toISOString(), now.toISOString())).toBe(true);
    });
    it('should return false is values differ (timestamp)', () => {
      expect(handlersManager.dateEquals(now.toISOString(), other.getTime())).toBe(false);
    });
    it('should return false is values differ (date)', () => {
      expect(handlersManager.dateEquals(now.toISOString(), other)).toBe(false);
    });
    it('should return false is values differ (iso)', () => {
      expect(handlersManager.dateEquals(now.toISOString(), other.toISOString())).toBe(false);
    });
  });
  describe('#dateNotEquals()', () => {
    const now = new Date();
    const other = new Date(now.getTime() + 1);

    it('should throw if env value is not a date', () => {
      expect(() => {
        handlersManager.dateNotEquals(now.toISOString(), 'foo');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a date', () => {
      expect(() => {
        handlersManager.dateNotEquals('foo', now.toISOString());
      }).toThrow(InvalidConditionValueError);
    });
    it('should throw if env value is date but NaN', () => {
      expect(() => {
        handlersManager.dateNotEquals(now.toISOString(), new Date('abc'));
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should return false is values match (timestamp)', () => {
      expect(handlersManager.dateNotEquals(now.toISOString(), now.getTime())).toBe(false);
    });
    it('should return false is values match (date)', () => {
      expect(handlersManager.dateNotEquals(now.toISOString(), now)).toBe(false);
    });
    it('should return false is values match (iso)', () => {
      expect(handlersManager.dateNotEquals(now.toISOString(), now.toISOString())).toBe(false);
    });
    it('should return true is values differ (timestamp)', () => {
      expect(handlersManager.dateNotEquals(now.toISOString(), other.getTime())).toBe(true);
    });
    it('should return true is values differ (date)', () => {
      expect(handlersManager.dateNotEquals(now.toISOString(), other)).toBe(true);
    });
    it('should return true is values differ (iso)', () => {
      expect(handlersManager.dateNotEquals(now.toISOString(), other.toISOString())).toBe(true);
    });
  });
  describe('#dateGreaterThan()', () => {
    const now = new Date();
    const greater = new Date(now.getTime() + 1);
    const lower = new Date(now.getTime() - 1);

    it('should throw if env value is not a date', () => {
      expect(() => {
        handlersManager.dateGreaterThan(now.toISOString(), 'foo');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a date', () => {
      expect(() => {
        handlersManager.dateGreaterThan('foo', now.toISOString());
      }).toThrow(InvalidConditionValueError);
    });
    it('should return true if greater', () => {
      expect(handlersManager.dateGreaterThan(now.toISOString(), greater)).toBe(true);
    });
    it('should return false if lower', () => {
      expect(handlersManager.dateGreaterThan(now.toISOString(), lower)).toBe(false);
    });
    it('should return false if equal', () => {
      expect(handlersManager.dateGreaterThan(now.toISOString(), now)).toBe(false);
    });
  });
  describe('#dateGreaterThanEquals()', () => {
    const now = new Date();
    const greater = new Date(now.getTime() + 1);
    const lower = new Date(now.getTime() - 1);

    it('should throw if env value is not a date', () => {
      expect(() => {
        handlersManager.dateGreaterThanEquals(now.toISOString(), 'foo');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a date', () => {
      expect(() => {
        handlersManager.dateGreaterThanEquals('foo', now.toISOString());
      }).toThrow(InvalidConditionValueError);
    });
    it('should return true if greater', () => {
      expect(handlersManager.dateGreaterThanEquals(now.toISOString(), greater)).toBe(true);
    });
    it('should return false if lower', () => {
      expect(handlersManager.dateGreaterThanEquals(now.toISOString(), lower)).toBe(false);
    });
    it('should return true if equal', () => {
      expect(handlersManager.dateGreaterThanEquals(now.toISOString(), now)).toBe(true);
    });
  });
  describe('#dateLowerThan()', () => {
    const now = new Date();
    const greater = new Date(now.getTime() + 1);
    const lower = new Date(now.getTime() - 1);

    it('should throw if env value is not a date', () => {
      expect(() => {
        handlersManager.dateLowerThan(now.toISOString(), 'foo');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a date', () => {
      expect(() => {
        handlersManager.dateLowerThan('foo', now.toISOString());
      }).toThrow(InvalidConditionValueError);
    });
    it('should return false if greater', () => {
      expect(handlersManager.dateLowerThan(now.toISOString(), greater)).toBe(false);
    });
    it('should return true if lower', () => {
      expect(handlersManager.dateLowerThan(now.toISOString(), lower)).toBe(true);
    });
    it('should return false if equal', () => {
      expect(handlersManager.dateLowerThan(now.toISOString(), now)).toBe(false);
    });
  });
  describe('#dateLowerThanEquals()', () => {
    const now = new Date();
    const greater = new Date(now.getTime() + 1);
    const lower = new Date(now.getTime() - 1);

    it('should throw if env value is not a date', () => {
      expect(() => {
        handlersManager.dateLowerThanEquals(now.toISOString(), 'foo');
      }).toThrow(InvalidEnvironmentValueError);
    });
    it('should throw if condition value is not a date', () => {
      expect(() => {
        handlersManager.dateLowerThanEquals('foo', now.toISOString());
      }).toThrow(InvalidConditionValueError);
    });
    it('should return false if greater', () => {
      expect(handlersManager.dateLowerThanEquals(now.toISOString(), greater)).toBe(false);
    });
    it('should return true if lower', () => {
      expect(handlersManager.dateLowerThanEquals(now.toISOString(), lower)).toBe(true);
    });
    it('should return true if equal', () => {
      expect(handlersManager.dateLowerThanEquals(now.toISOString(), now)).toBe(true);
    });
  });
});
