import { describe, expect, it } from 'vitest';
import { parseConditionValue } from '../../src/utils/parse-condition-value';

describe('parseConditionValue()', () => {
  const environment = { a: { b: 'nested' }, 'a-b_c': 'dashed', x9: 'digit', 'a/b': 'slash', 'a:b': 'colon' };

  it('resolves a {{{path}}} reference against the environment', () => {
    expect(parseConditionValue('{{{a.b}}}', environment)).toStrictEqual(['nested']);
  });

  it('accepts letters, digits, dots, dashes and underscores in a reference', () => {
    expect(parseConditionValue('{{{a-b_c}}}', environment)).toStrictEqual(['dashed']);
    expect(parseConditionValue('{{{x9}}}', environment)).toStrictEqual(['digit']);
  });

  it('treats any other character as a literal value, not a reference', () => {
    // `[a-zA-Z.-_0-9]` up to 1.x: `.-_` was a range ('.' to '_'), so these resolved as references.
    for (const literal of ['{{{a/b}}}', '{{{a:b}}}', '{{{a@b}}}', '{{{a[b}}}', '{{{a^b}}}', '{{{a=b}}}', '{{{a?b}}}']) {
      expect(parseConditionValue(literal, environment)).toStrictEqual([literal]);
    }
  });

  it('wraps a plain value, and passes the array form through', () => {
    expect(parseConditionValue('foo', environment)).toStrictEqual(['foo']);
    expect(parseConditionValue(['foo', 'bar'], environment)).toStrictEqual(['foo', 'bar']);
  });

  it('still resolves a one-element array holding a reference, as exec always did', () => {
    expect(parseConditionValue(['{{{a.b}}}'], environment)).toStrictEqual(['nested']);
  });
});
