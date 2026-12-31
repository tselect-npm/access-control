import type { TAction } from './action';
import type { TEnvironment } from './environment';
import type { TPermission } from './permission';
import type { TResource } from './resource';

export type TAccessConstructorOptions = {
  consideredPermissions: TPermission[];
  environment: TEnvironment | null | undefined;
  resource: TResource;
  action: TAction;
};
