import type { ConditionOperator } from '../constants/condition-operator';
import type { TPermissionConditionOperatorDescription } from './permission-condition-operator-description';

export type TPermissionCondition = {
  [operator in ConditionOperator]?: TPermissionConditionOperatorDescription;
};
