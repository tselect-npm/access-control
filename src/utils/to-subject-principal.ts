import Lodash from 'lodash';
import type { ISubject } from '../interfaces/subject';
import type { TSubjectOrPrincipal } from '../types/subject-or-principal';
import type { TSubjectPrincipal } from '../types/subject-principal';

export function toSubjectPrincipal(subjectOrPrincipal: TSubjectOrPrincipal): TSubjectPrincipal {
  return Lodash.isObject(subjectOrPrincipal)
    ? (subjectOrPrincipal as ISubject<object>).getPrincipal()
    : (subjectOrPrincipal as TSubjectPrincipal);
}
