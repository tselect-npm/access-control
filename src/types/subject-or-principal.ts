import type { ISubject } from '../interfaces/subject';
import type { TSubjectPrincipal } from './subject-principal';

export type TSubjectOrPrincipal<T extends object = object> = TSubjectPrincipal | ISubject<T>;
