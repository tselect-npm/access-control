import { describe, expect, it } from 'vitest';

import { toSubjectPrincipal } from '../../src';
import { ISubject } from '../../src/interfaces/subject';

describe('toSubjectPrincipal()', () => {
  it('should return the parameter value', () => {
    expect(toSubjectPrincipal('1')).toBe('1');
  });
  it('should return the subject principal', () => {
    expect(toSubjectPrincipal({ getPrincipal: () => '1' } as ISubject<any>)).toBe('1');
  });
});
