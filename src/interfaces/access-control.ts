import type { TAction } from '../types/action';
import type { TResource } from '../types/resource';
import type { IAccess } from './access';
import type { ISubject } from './subject';

export interface IAccessControl {
  // biome-ignore lint/complexity/noBannedTypes: `{}` accepts any environment value; narrowing it would break implementers and callers
  authorize(subject: ISubject<object>, resource: TResource, action: TAction, environment?: {}): Promise<IAccess>;
  // biome-ignore lint/complexity/noBannedTypes: as above
  can(subject: ISubject<object>, resource: TResource, action: TAction, environment?: {}): Promise<boolean>;
}
