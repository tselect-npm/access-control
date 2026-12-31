import type { TEnvironment } from '../types/environment';
import { Keys } from './keys';
import { makeArray } from './make-array';

/**
 * Resolves a permission's condition value to the list of values to compare against.
 *
 * Accepts the array form as well as the string one: a permission may list several
 * values (`foo: ['bar', 'baz']`), which reach this function as they are.
 *
 * `String(value)` reproduces what `exec` always did to an array — join it with
 * commas — so a one-element `['{{{path}}}']` still resolves as a reference, as it
 * has since 1.0.0.
 */
export function parseConditionValue(value: string | string[], environment: TEnvironment): string[] {
  const match: string[] | null = /^{{{([a-zA-Z.-_0-9]+)}}}$/g.exec(String(value));

  if (match) {
    return Keys.getValues(environment, match[1]);
  }

  return makeArray(value);
}
