export class InvalidConditionValueError extends Error {
  private value: unknown;

  public constructor(value: unknown) {
    super(`Invalid condition value: ${value}`);
    this.value = value;
  }

  public getValue(): unknown {
    return this.value;
  }

  public static hasInstance(err: unknown): err is InvalidConditionValueError {
    return err instanceof InvalidConditionValueError;
  }
}
