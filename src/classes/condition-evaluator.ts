import Lodash from 'lodash';
import { ConditionEvaluationErrorCode } from '../constants/condition-evaluation-error-code';
import type { ConditionModifier } from '../constants/condition-modifier';
import type { ConditionOperator } from '../constants/condition-operator';
import type { IConditionEvaluation } from '../interfaces/condition-evaluation';
import type { IConditionEvaluator } from '../interfaces/condition-evaluator';
import type { IConditionModifiersManager } from '../interfaces/condition-modifiers-manager';
import type { IConditionOperatorsManager } from '../interfaces/condition-operators-manager';
import type { TConditionEvaluationFactory } from '../types/condition-evaluation-factory';
import type { TConditionEvaluatorConstructorOptions } from '../types/condition-evaluator-constructor-options';
import type { TConditionModifierHandler } from '../types/condition-modifier-handler';
import type { TConditionOperatorHandler } from '../types/condition-operator-handler';
import type { TConditionValue } from '../types/condition-value';
import type { TEnvironment } from '../types/environment';
import type { TPermissionCondition } from '../types/permission-condition';
import type { TPermissionConditionOperatorDescription } from '../types/permission-condition-operator-description';
import { Keys } from '../utils/keys';
import { parseConditionValue } from '../utils/parse-condition-value';
import { ConditionEvaluation } from './condition-evaluation';
import { ConditionModifiersManager } from './condition-modifiers-manager';
import { ConditionOperatorsManager } from './condition-operators-manager';
import { InvalidConditionValueError } from './errors/invalid-condition-value';
import { InvalidEnvironmentValueError } from './errors/invalid-enviroment-value';

const defaultConditionOperatorsHandlerManager = new ConditionOperatorsManager();
const defaultConditionModifierHandlerManager = new ConditionModifiersManager();
const defaultConditionEvaluationFactory = () => new ConditionEvaluation();

export class ConditionEvaluator implements IConditionEvaluator {
  private conditionOperatorsHandlerManager: IConditionOperatorsManager;
  private conditionModifierHandlerManager: IConditionModifiersManager;
  private conditionEvaluationFactory: TConditionEvaluationFactory;

  public constructor(options: TConditionEvaluatorConstructorOptions = {}) {
    this.conditionOperatorsHandlerManager =
      options.conditionOperatorsHandlerManager || defaultConditionOperatorsHandlerManager;
    this.conditionModifierHandlerManager =
      options.conditionModifierHandlerManager || defaultConditionModifierHandlerManager;
    this.conditionEvaluationFactory = options.conditionEvaluationFactory || defaultConditionEvaluationFactory;
  }

  public evaluate(condition: TPermissionCondition | null | undefined, environment: TEnvironment): IConditionEvaluation {
    const evaluation = this.conditionEvaluationFactory();

    if (!condition) {
      return evaluation.succeed();
    }

    if (!Lodash.isPlainObject(condition)) {
      return evaluation.error(ConditionEvaluationErrorCode.MALFORMED_CONDITION, { value: condition });
    }

    const operators = Object.keys(condition);

    for (const operator of operators) {
      // Operators and modifiers are looked up by the name the permission spells, which
      // the managers' interfaces cannot express: anything not a method is refused below.
      const operatorHandler = (this.conditionOperatorsHandlerManager as unknown as Record<string, unknown>)[
        operator
      ] as TConditionOperatorHandler;

      if (typeof operatorHandler !== 'function') {
        return evaluation.error(ConditionEvaluationErrorCode.UNKNOWN_OPERATOR, { value: operator });
      }

      const operatorDescription = condition[operator as ConditionOperator] as TPermissionConditionOperatorDescription;
      const modifiers = Object.keys(operatorDescription);

      for (const modifier of modifiers) {
        const modifierHandler = (this.conditionModifierHandlerManager as unknown as Record<string, unknown>)[
          modifier
        ] as TConditionModifierHandler;

        if (typeof modifierHandler !== 'function') {
          return evaluation.error(ConditionEvaluationErrorCode.UNKNOWN_MODIFIER, { value: modifier });
        }

        const modifierHash = operatorDescription[modifier as ConditionModifier] as Record<
          string,
          TConditionValue | TConditionValue[]
        >;
        const attributePaths = Object.keys(modifierHash);

        for (const attributePath of attributePaths) {
          const environmentValues = Keys.getValues(environment, attributePath).map((value) => {
            // The evaluation requires simple values. If `foo.bar` resolves to an object, we then consider that it does
            // not resolve to a valid value and evaluate it as non-existing.
            if (Lodash.isPlainObject(value)) {
              return undefined;
            }
            return value;
          });

          const conditionValues = parseConditionValue(modifierHash[attributePath], environment);

          let matches: boolean;

          try {
            matches = modifierHandler.call(
              this.conditionModifierHandlerManager,
              operatorHandler.bind(this.conditionOperatorsHandlerManager),
              conditionValues,
              environmentValues,
            );
          } catch (err) {
            switch (true) {
              case InvalidEnvironmentValueError.hasInstance(err):
                return evaluation.error(ConditionEvaluationErrorCode.INVALID_ENVIRONMENT_VALUE, {
                  value: err.getValue(),
                  operator: operator as ConditionOperator,
                  modifier: modifier as ConditionModifier,
                  attribute: attributePath,
                });
              case InvalidConditionValueError.hasInstance(err):
                return evaluation.error(ConditionEvaluationErrorCode.INVALID_CONDITION_VALUE, {
                  value: err.getValue(),
                  operator: operator as ConditionOperator,
                  modifier: modifier as ConditionModifier,
                  attribute: attributePath,
                });
              /* istanbul ignore next */
              default:
                throw err;
            }
          }

          // Return early if any handler failed.
          if (!matches) {
            return evaluation.fail();
          }
        }
      }
    }

    // If we haven't returned yet, that means that all conditions were met and the evaluation is a success.
    return evaluation.succeed();
  }
}
