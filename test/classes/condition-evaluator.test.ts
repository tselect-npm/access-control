import { describe, expect, it } from 'vitest';

import { ConditionEvaluator } from '../../src';
import { ConditionEvaluationErrorCode } from '../../src/constants/condition-evaluation-error-code';
import { ConditionEvaluationResultCode } from '../../src/constants/condition-evaluation-result-code';
import type { TPermissionCondition } from '../../src/types/permission-condition';

class TestableConditionEvaluator extends ConditionEvaluator {}

describe('ConditionEvaluator', () => {
  const conditionEvaluator = new TestableConditionEvaluator();

  describe('#evaluate()', () => {
    it('should return a positive evaluation if no condition', () => {
      const evaluation = conditionEvaluator.evaluate(null, {});
      expect(evaluation.succeeded()).toBe(true);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.SUCCESS);
      expect(evaluation.getErrorCode()).toBe(null);
      expect(evaluation.getErrorDetails()).toBe(null);
    });
    it('should return a positive evaluation for an empty condition', () => {
      const evaluation = conditionEvaluator.evaluate({}, {});
      expect(evaluation.succeeded()).toBe(true);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.SUCCESS);
      expect(evaluation.getErrorCode()).toBe(null);
      expect(evaluation.getErrorDetails()).toBe(null);
    });
    it('should return a negative evaluation if condition is invalid', () => {
      const evaluation = conditionEvaluator.evaluate([] as unknown as TPermissionCondition, {});
      expect(evaluation.succeeded()).toBe(false);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.ERROR);
      expect(evaluation.getErrorCode()).toBe(ConditionEvaluationErrorCode.MALFORMED_CONDITION);
      expect(evaluation.getErrorDetails()).toStrictEqual({ value: [] });
    });
    it('should return a negative evaluation if condition contains an unknown operator', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          wrong: { exactValue: 'blah' },
        } as unknown as TPermissionCondition,
        { foo: '' },
      );
      expect(evaluation.succeeded()).toBe(false);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.ERROR);
      expect(evaluation.getErrorCode()).toBe(ConditionEvaluationErrorCode.UNKNOWN_OPERATOR);
      expect(evaluation.getErrorDetails()).toStrictEqual({ value: 'wrong' });
    });
    it('should return a negative evaluation if condition contains an unknown modifier', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: { foo: 'blah' },
        } as unknown as TPermissionCondition,
        { foo: '' },
      );
      expect(evaluation.succeeded()).toBe(false);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.ERROR);
      expect(evaluation.getErrorCode()).toBe(ConditionEvaluationErrorCode.UNKNOWN_MODIFIER);
      expect(evaluation.getErrorDetails()).toStrictEqual({ value: 'foo' });
    });
    it('should return a positive evaluation if condition is met', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: {
            simpleValue: {
              foo: '13',
            },
          },
        },
        { foo: 15 },
      );
      expect(evaluation.succeeded()).toBe(true);
    });
    it('should return a positive evaluation if env is undefined but operator is optional', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: {
            simpleValueIfExists: {
              foo: '13',
            },
          },
        },
        {},
      );
      expect(evaluation.succeeded()).toBe(true);
    });
    it('should return a negative evaluation if condition is NOT met', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: {
            simpleValueIfExists: {
              foo: '13',
            },
          },
        },
        { foo: 11 },
      );
      expect(evaluation.succeeded()).toBe(false);
    });
    it('should report a plain failure, with no error code or details, when the condition is NOT met', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: {
            simpleValueIfExists: {
              foo: '13',
            },
          },
        },
        { foo: 11 },
      );
      expect(evaluation.succeeded()).toBe(false);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.FAILURE);
      expect(evaluation.getErrorCode()).toBe(null);
      expect(evaluation.getErrorDetails()).toBe(null);
    });
    it('should return a negative evaluation if env value is invalid', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: {
            simpleValueIfExists: {
              foo: '13',
            },
          },
        },
        { foo: true },
      );
      expect(evaluation.succeeded()).toBe(false);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.ERROR);
      expect(evaluation.getErrorCode()).toBe(ConditionEvaluationErrorCode.INVALID_ENVIRONMENT_VALUE);
      expect(evaluation.getErrorDetails()).toStrictEqual({
        attribute: 'foo',
        operator: 'numberGreaterThan',
        modifier: 'simpleValueIfExists',
        value: true,
      });
    });
    it('should return a negative evaluation if condition value is invalid', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberGreaterThan: {
            simpleValueIfExists: {
              foo: 'true',
            },
          },
        },
        { foo: 13 },
      );
      expect(evaluation.succeeded()).toBe(false);
      expect(evaluation.getResultCode()).toBe(ConditionEvaluationResultCode.ERROR);
      expect(evaluation.getErrorCode()).toBe(ConditionEvaluationErrorCode.INVALID_CONDITION_VALUE);
      expect(evaluation.getErrorDetails()).toStrictEqual({
        attribute: 'foo',
        operator: 'numberGreaterThan',
        modifier: 'simpleValueIfExists',
        value: 'true',
      });
    });
    it('should return a positive evaluation using variables', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberEquals: {
            simpleValue: {
              'foo.id': '{{{bar.id}}}',
            },
          },
        },
        { foo: { id: 1 }, bar: { id: 1 } },
      );
      expect(evaluation.succeeded()).toBe(true);
    });
    it('should ignore object values (simple object - required match)', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberEquals: {
            forAllValues: {
              foo: '{{{allowed.id}}}',
            },
          },
        },
        { foo: { id: 1 }, allowed: { ids: [1] } },
      );
      expect(evaluation.succeeded()).toBe(false);
    });

    it('should ignore object values (simple object - optional match)', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberEquals: {
            forAllValuesIfExists: {
              foo: '{{{allowed.id}}}',
            },
          },
        },
        { foo: { id: 1 }, allowed: { ids: [1] } },
      );
      expect(evaluation.succeeded()).toBe(true);
    });

    it('should ignore object values (nested object - required match)', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberEquals: {
            forAllValues: {
              foo: '{{{allowed.id}}}',
            },
          },
        },
        { foo: [{ id: 1 }], allowed: { ids: [1] } },
      );
      expect(evaluation.succeeded()).toBe(false);
    });

    it('should ignore object values (nested object - optional match)', () => {
      const evaluation = conditionEvaluator.evaluate(
        {
          numberEquals: {
            forAllValuesIfExists: {
              foo: '{{{allowed.id}}}',
            },
          },
        },
        { foo: [{ id: 1 }], allowed: { ids: [1] } },
      );
      expect(evaluation.succeeded()).toBe(true);
    });
  });
});
