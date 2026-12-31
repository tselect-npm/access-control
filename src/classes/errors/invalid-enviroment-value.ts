export class InvalidEnvironmentValueError extends Error {
  private value: unknown;

  public constructor(value: unknown) {
    super(`Invalid environment value: ${value}`);
    this.value = value;
  }

  public getValue(): unknown {
    return this.value;
  }

  public static hasInstance(err: unknown): err is InvalidEnvironmentValueError {
    return err instanceof InvalidEnvironmentValueError;
  }
}
