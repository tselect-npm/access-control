import type { PermissionEffect } from '../constants/permission-effect';

/**
 * A permission's effect: the enum member or its string value. Permissions loaded from JSON or a database carry
 * `'allow'` / `'deny'`, and the comparisons are on the string value anyway.
 */
export type TPermissionEffect = PermissionEffect | `${PermissionEffect}`;
