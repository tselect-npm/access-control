import type { IConditionModifiersManager } from '../interfaces/condition-modifiers-manager';
import type { IConditionOperatorsManager } from '../interfaces/condition-operators-manager';
import type { TConditionEvaluationFactory } from './condition-evaluation-factory';

export type TConditionEvaluatorConstructorOptions = {
  conditionOperatorsHandlerManager?: IConditionOperatorsManager;
  conditionModifierHandlerManager?: IConditionModifiersManager;
  conditionEvaluationFactory?: TConditionEvaluationFactory;
};
