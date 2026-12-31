import type { ConditionModifier } from '../constants/condition-modifier';
import type { TAttributeName } from './attribute-name';
import type { TConditionValue } from './condition-value';

export type TPermissionConditionOperatorDescription = {
  [modifier in ConditionModifier]?: {
    [attributeName in TAttributeName]: TConditionValue | TConditionValue[];
  };
};
