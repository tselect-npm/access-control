import type { TPermission } from './permission';
import type { TPermissionId } from './permission-id';

export type TCreatePermission = Pick<
  TPermission,
  'effect' | 'resource' | 'action' | 'condition' | 'returnedAttributes' | 'customData'
> & { id?: TPermissionId };
