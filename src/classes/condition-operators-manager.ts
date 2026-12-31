import Lodash from 'lodash';
import moment, { type Moment } from 'moment';
import type { IConditionOperatorsManager } from '../interfaces/condition-operators-manager';
import type { TConstructible } from '../types/constructible';
import { Keys } from '../utils/keys';
import { InvalidConditionValueError } from './errors/invalid-condition-value';
import { InvalidEnvironmentValueError } from './errors/invalid-enviroment-value';

const iso8601Reg =
  /^([+-]?\d{4}(?!\d{2}\b))((-?)((0[1-9]|1[0-2])(\3([12]\d|0[1-9]|3[01]))?|W([0-4]\d|5[0-2])(-?[1-7])?|(00[1-9]|0[1-9]\d|[12]\d{2}|3([0-5]\d|6[1-6])))([T\s]((([01]\d|2[0-3])((:?)[0-5]\d)?|24:?00)([.,]\d+(?!:))?)?(\17[0-5]\d([.,]\d+)?)?([zZ]|([+-])([01]\d|2[0-3]):?([0-5]\d)?)?)?)?$/;

export class ConditionOperatorsManager implements IConditionOperatorsManager {
  /*********************
   * String
   ********************/
  public stringEquals(conditionValue: string, environmentValue: unknown): boolean {
    if (!this.isString(environmentValue)) {
      throw new InvalidEnvironmentValueError(environmentValue);
    }

    return environmentValue === conditionValue;
  }

  public stringNotEquals(conditionValue: string, environmentValue: unknown): boolean {
    return !this.stringEquals(conditionValue, environmentValue);
  }

  public stringImplies(conditionValue: string, environmentValue: unknown): boolean {
    if (!this.isString(environmentValue)) {
      throw new InvalidEnvironmentValueError(environmentValue);
    }

    return Keys.implies(conditionValue, environmentValue);
  }

  public stringNotImplies(conditionValue: string, environmentValue: unknown): boolean {
    return !this.stringImplies(conditionValue, environmentValue);
  }

  /*********************
   * Number
   ********************/
  public numberEquals(conditionValue: string, environmentValue: unknown): boolean {
    if (!this.isNumber(environmentValue)) {
      throw new InvalidEnvironmentValueError(environmentValue);
    }
    return environmentValue === this.castToNumber(conditionValue, InvalidConditionValueError);
  }

  public numberNotEquals(conditionValue: string, environmentValue: unknown): boolean {
    return !this.numberEquals(conditionValue, environmentValue);
  }

  public numberGreaterThan(conditionValue: string, environmentValue: unknown): boolean {
    if (!this.isNumber(environmentValue)) {
      throw new InvalidEnvironmentValueError(environmentValue);
    }

    return this.castToNumber(conditionValue, InvalidConditionValueError) < environmentValue;
  }

  public numberGreaterThanEquals(conditionValue: string, environmentValue: unknown): boolean {
    return (
      this.numberEquals(conditionValue, environmentValue) || this.numberGreaterThan(conditionValue, environmentValue)
    );
  }

  public numberLowerThan(conditionValue: string, environmentValue: unknown): boolean {
    if (!this.isNumber(environmentValue)) {
      throw new InvalidEnvironmentValueError(environmentValue);
    }

    return this.castToNumber(conditionValue, InvalidConditionValueError) > environmentValue;
  }

  public numberLowerThanEquals(conditionValue: string, environmentValue: unknown): boolean {
    return (
      this.numberEquals(conditionValue, environmentValue) || this.numberLowerThan(conditionValue, environmentValue)
    );
  }

  /*********************
   * Boolean
   ********************/
  public bool(conditionValue: string, environmentValue: unknown): boolean {
    if (!this.isBoolean(environmentValue)) {
      throw new InvalidEnvironmentValueError(environmentValue);
    }
    return this.castToBoolean(conditionValue, InvalidConditionValueError) === environmentValue;
  }

  /*********************
   * Null
   ********************/
  public null(conditionValue: string, environmentValue: unknown): boolean {
    return this.castToBoolean(conditionValue, InvalidConditionValueError) === (environmentValue === null);
  }

  /*********************
   * Date
   ********************/
  public dateEquals(conditionValue: string, environmentValue: unknown): boolean {
    const conditionDate = this.castToMoment(conditionValue, InvalidConditionValueError);
    const environmentDate = this.castToMoment(environmentValue, InvalidEnvironmentValueError);
    return conditionDate.isSame(environmentDate);
  }

  public dateNotEquals(conditionValue: string, environmentValue: unknown): boolean {
    return !this.dateEquals(conditionValue, environmentValue);
  }

  public dateGreaterThan(conditionValue: string, environmentValue: unknown): boolean {
    const conditionDate = this.castToMoment(conditionValue, InvalidConditionValueError);
    const environmentDate = this.castToMoment(environmentValue, InvalidEnvironmentValueError);
    return conditionDate.isBefore(environmentDate);
  }

  public dateGreaterThanEquals(conditionValue: string, environmentValue: unknown): boolean {
    return this.dateEquals(conditionValue, environmentValue) || this.dateGreaterThan(conditionValue, environmentValue);
  }

  public dateLowerThan(conditionValue: string, environmentValue: unknown): boolean {
    const conditionDate = this.castToMoment(conditionValue, InvalidConditionValueError);
    const environmentDate = this.castToMoment(environmentValue, InvalidEnvironmentValueError);
    return conditionDate.isAfter(environmentDate);
  }

  public dateLowerThanEquals(conditionValue: string, environmentValue: unknown): boolean {
    return this.dateEquals(conditionValue, environmentValue) || this.dateLowerThan(conditionValue, environmentValue);
  }

  /*********************
   * Utilities
   ********************/
  protected castToNumber(
    value: unknown,
    errorCtor: TConstructible<InvalidConditionValueError | InvalidEnvironmentValueError>,
  ): number {
    const num = Number.parseFloat(value as string);

    // String(value) only runs once value has parsed as a number, so it is never null or undefined.
    const isValid = this.isNumber(num) && String(value) === num.toString(10);

    if (!isValid) {
      throw new errorCtor(value);
    }

    return num;
  }

  protected castToBoolean(
    value: unknown,
    errorCtor: TConstructible<InvalidConditionValueError | InvalidEnvironmentValueError>,
  ): boolean {
    const bool = value === 'true' ? true : value === 'false' ? false : null;

    if (bool === null) {
      throw new errorCtor(value);
    }

    return bool;
  }

  protected castToMoment(
    value: unknown,
    errorCtor: TConstructible<InvalidConditionValueError | InvalidEnvironmentValueError>,
  ): Moment {
    if (!this.isDateLike(value)) {
      throw new errorCtor(value);
    }

    const mom = moment(value as moment.MomentInput);

    if (!mom.isValid()) {
      throw new errorCtor(value);
    }

    return mom;
  }

  protected isNumber(value: unknown): value is number {
    // Same answer as the old `!isNaN(value) && isNumber(value)` for every number and boxed
    // Number; the type check now runs first, so a BigInt or Symbol is \`false\` rather than a TypeError.
    return Lodash.isNumber(value) && !Number.isNaN(Number(value));
  }

  protected isString(value: unknown): value is string {
    return Lodash.isString(value);
  }

  protected isBoolean(value: unknown): value is boolean {
    return Lodash.isBoolean(value);
  }

  protected isDateLike(value: unknown): boolean {
    return (
      (this.isNumber(value) && Number.parseInt(String(value), 10) === value) || // Integer/timestamp
      moment.isDate(value) || // Native date
      (this.isString(value) && iso8601Reg.test(value))
    ); // ISO string
  }
}
