import type { ConditionModifier } from '../constants/condition-modifier';
import type { ConditionOperator } from '../constants/condition-operator';
import type { TAttributeName } from './attribute-name';

export type TConditionEvaluationMalformedConditionErrorDetails = {
  // biome-ignore lint/suspicious/noExplicitAny: the offending value, read by consumers; unknown would break their property access
  value: any;
};
export type TConditionEvaluationUnknownOperatorErrorDetails = {
  value: string;
};
export type TConditionEvaluationUnknownModifierErrorDetails = {
  value: string;
};
export type TConditionEvaluationInvalidEnvironmentValueErrorDetails = {
  // biome-ignore lint/suspicious/noExplicitAny: the offending value, read by consumers; unknown would break their property access
  value: any;
  attribute: TAttributeName;
  operator: ConditionOperator;
  modifier: ConditionModifier;
};
export type TConditionEvaluationInvalidConditionValueErrorDetails = {
  // biome-ignore lint/suspicious/noExplicitAny: the offending value, read by consumers; unknown would break their property access
  value: any;
  attribute: TAttributeName;
  operator: ConditionOperator;
  modifier: ConditionModifier;
};
export type TConditionEvaluationErrorDetails =
  | TConditionEvaluationUnknownOperatorErrorDetails
  | TConditionEvaluationUnknownModifierErrorDetails
  | TConditionEvaluationInvalidEnvironmentValueErrorDetails
  | TConditionEvaluationInvalidConditionValueErrorDetails;
