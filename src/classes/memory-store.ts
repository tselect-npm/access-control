import Lodash from 'lodash';
import type { IStore } from '../interfaces/store';
import type { ISubject } from '../interfaces/subject';
import type { TCreatePermission } from '../types/create-permission';
import type { TPermission } from '../types/permission';
import type { TPermissionId } from '../types/permission-id';
import type { TPermissionOrId } from '../types/permission-or-id';
import type { TRole } from '../types/role';
import type { TSubjectOrPrincipal } from '../types/subject-or-principal';
import type { TSubjectPrincipal } from '../types/subject-principal';
import { toPermissionId } from '../utils/to-permission-id';
import { toSubjectPrincipal } from '../utils/to-subject-principal';
import { Subject } from './subject';

export class MemoryStore implements IStore {
  private permissions: Map<TPermissionId, TPermission>;
  private subjects: Map<TSubjectPrincipal, ISubject<object>>;
  private subjectRoles: Map<TSubjectPrincipal, Set<TRole>>;
  private rolePermissions: Map<TRole, Set<TPermissionId>>;

  public constructor() {
    this.subjects = new Map();
    this.permissions = new Map();
    this.subjectRoles = new Map();
    this.rolePermissions = new Map();
  }

  public createPermission(permission: TCreatePermission): TPermission {
    if (!permission.id) {
      permission.id = globalThis.crypto.randomUUID();
    }
    this.permissions.set(permission.id, permission as TPermission);
    return permission as TPermission;
  }

  public deletePermission(permissionOrId: TPermissionOrId): this {
    const id = toPermissionId(permissionOrId);
    this.permissions.delete(id);
    for (const set of this.rolePermissions.values()) {
      set.delete(id);
    }
    return this;
  }

  public replacePermission(permission: TPermission): this {
    this.permissions.set(permission.id, permission);
    return this;
  }

  public addPermissionToRole(role: TRole, permissionOrId: TPermissionOrId): this {
    let id = toPermissionId(permissionOrId);
    if (!this.permissions.has(id)) {
      if (Lodash.isPlainObject(permissionOrId)) {
        // Read the id back: createPermission assigns one when the permission has none.
        id = this.createPermission(permissionOrId as TPermission).id;
      } else {
        throw new Error(`Not an existing permission: ${id}.`);
      }
    }
    if (this.rolePermissions.get(role)) {
      (<Set<TPermissionId>>this.rolePermissions.get(role)).add(id);
    } else {
      this.rolePermissions.set(role, new Set([id]));
    }
    return this;
  }

  public addPermissionsToRole(role: TRole, permissions: TPermissionOrId[]): this {
    for (const permission of permissions) {
      this.addPermissionToRole(role, permission);
    }
    return this;
  }

  public removePermissionFromRole(role: string, permissionOrId: TPermissionOrId): this {
    const id = toPermissionId(permissionOrId);
    if (this.rolePermissions.has(role)) {
      (<Set<TPermissionId>>this.rolePermissions.get(role)).delete(id);
    }
    return this;
  }

  public addRoleToSubject(subjectOrPrincipal: TSubjectOrPrincipal, role: string): this {
    const principal = toSubjectPrincipal(subjectOrPrincipal);
    if (!this.subjects.has(principal)) {
      if (subjectOrPrincipal instanceof Subject) {
        this.createSubject(subjectOrPrincipal);
      } else {
        throw new Error(`Not an existing subject: ${principal}`);
      }
    }
    if (this.subjectRoles.has(principal)) {
      (<Set<TRole>>this.subjectRoles.get(principal)).add(role);
    } else {
      this.subjectRoles.set(principal, new Set([role]));
    }
    return this;
  }

  public removeRoleFromSubject(subjectOrPrincipal: TSubjectOrPrincipal, role: string): this {
    const principal = toSubjectPrincipal(subjectOrPrincipal);
    if (this.subjectRoles.has(principal)) {
      (<Set<TRole>>this.subjectRoles.get(principal)).delete(role);
    }
    return this;
  }

  public getRolesForSubject(subjectOrPrincipal: TSubjectOrPrincipal): string[] {
    return Array.from(this.subjectRoles.get(toSubjectPrincipal(subjectOrPrincipal)) || []);
  }

  public getPermissionsForRole(role: string): TPermission[] {
    return Array.from(this.rolePermissions.get(role) || []).map((id) => {
      return this.permissions.get(id) as TPermission;
    });
  }

  public getPermissionsForSubject(subject: ISubject<object>): TPermission[] {
    const roles = this.getRolesForSubject(subject);
    return this.getPermissionsForRoles(roles);
  }

  public createSubject(subject: ISubject<object>): this {
    this.subjects.set(subject.getPrincipal(), subject);
    return this;
  }

  public deleteSubject(subjectOrPrincipal: TSubjectOrPrincipal): this {
    const principal = toSubjectPrincipal(subjectOrPrincipal);
    this.subjects.delete(principal);
    return this;
  }

  public getPermissionsForRoles(roles: string[]): TPermission[] {
    return roles.reduce((acc, role) => {
      return acc.concat(this.getPermissionsForRole(role));
    }, [] as TPermission[]);
  }

  public getPermissions(): TPermission[] {
    return Array.from(this.permissions.values());
  }

  public getPermissionById(id: TPermissionId): TPermission | undefined {
    return this.permissions.get(id);
  }

  public getSubjects(): ISubject<object>[] {
    return Array.from(this.subjects.values());
  }

  public getSubjectByPrincipal(subjectPrincipal: TSubjectPrincipal): ISubject<object> | undefined {
    return this.subjects.get(subjectPrincipal);
  }
}
