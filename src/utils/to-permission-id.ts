import Lodash from 'lodash';
import type { TPermission } from '../types/permission';
import type { TPermissionId } from '../types/permission-id';
import type { TPermissionOrId } from '../types/permission-or-id';

export function toPermissionId(permissionOrId: TPermissionOrId): TPermissionId {
  return Lodash.isPlainObject(permissionOrId) ? (<TPermission>permissionOrId).id : <TPermissionId>permissionOrId;
}
