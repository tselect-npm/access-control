import type { TEnvironment } from '../types/environment';
import type { TPermissionCondition } from '../types/permission-condition';
import type { IConditionEvaluation } from './condition-evaluation';

export interface IConditionEvaluator {
  evaluate(condition: TPermissionCondition | null | undefined, environment: TEnvironment): IConditionEvaluation;
}
