import type { PermissionEffect } from '../constants/permission-effect';
import type { TAction } from './action';
import type { TAttributeName } from './attribute-name';
import type { TPermissionCondition } from './permission-condition';
import type { TPermissionId } from './permission-id';
import type { TResource } from './resource';
import type { TWildCard } from './wild-card';

export type TPermission = {
  id: TPermissionId;
  effect: PermissionEffect;
  resource: TResource | TResource[];
  action: TAction | TAction[];
  returnedAttributes?: TAttributeName[] | TWildCard;
  condition?: TPermissionCondition;
  // biome-ignore lint/complexity/noBannedTypes: accepts any non-nullish value, primitives included; `object` would narrow it
  customData?: Object;
};
