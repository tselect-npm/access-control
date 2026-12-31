import type { ConditionModifier } from '../constants/condition-modifier';
import type { TConditionModifierHandler } from '../types/condition-modifier-handler';

export type TConditionModifierHandlerManager = {
  [modifier in ConditionModifier]: TConditionModifierHandler;
};

export interface IConditionModifiersManager extends TConditionModifierHandlerManager {}
