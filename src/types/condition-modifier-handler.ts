import type { TConditionOperatorHandler } from './condition-operator-handler';
import type { TConditionValue } from './condition-value';

export type TConditionModifierHandler = (
  handler: TConditionOperatorHandler,
  conditionValues: TConditionValue[],
  environmentValues: unknown[],
) => boolean;
