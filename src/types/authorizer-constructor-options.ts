import type { IConditionEvaluator } from '../interfaces/condition-evaluator';
import type { TAccessFactory } from './access-factory';
import type { TConditionEvaluatorConstructorOptions } from './condition-evaluator-constructor-options';

export type TAuthorizerConstructorOptions = {
  accessFactory?: TAccessFactory;
  conditionEvaluator?: IConditionEvaluator;
  conditionEvaluatorOptions?: TConditionEvaluatorConstructorOptions;
};
