/**
 * Wraps a value in an array, unless it already is one.
 *
 * Vendored from `@bluejay/utils@4.0.0`, which this package depended on for this
 * function alone. Sets and `arguments` objects are spread rather than wrapped,
 * matching the original; the tag check (rather than `instanceof`) keeps lodash's
 * cross-realm behaviour.
 */
export function makeArray<T>(value: T[] | IArguments | T | Set<T>): T[] {
  if (Array.isArray(value)) {
    return value;
  }

  const tag = Object.prototype.toString.call(value);
  if (tag === '[object Set]' || tag === '[object Arguments]') {
    return Array.from(value as Iterable<T>);
  }

  return [value as T];
}
