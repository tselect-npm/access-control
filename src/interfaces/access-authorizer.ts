import type { TAction } from '../types/action';
import type { TEnvironment } from '../types/environment';
import type { TPermission } from '../types/permission';
import type { TResource } from '../types/resource';
import type { IAccess } from './access';

export interface IAccessAuthorizer {
  authorize(resource: TResource, action: TAction, permissions: TPermission[], environment?: TEnvironment): IAccess;
}
