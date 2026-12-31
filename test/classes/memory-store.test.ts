import { describe, expect, it } from 'vitest';

import { MemoryStore } from '../../src';
import { Subject } from '../../src/classes/subject';
import { PermissionEffect } from '../../src/constants/permission-effect';
import type { TPermission } from '../../src/types/permission';

describe('MemoryStore', () => {
  class TestSubject extends Subject<{ id: number }> {
    getPrincipal() {
      return this.get('id');
    }
  }

  describe('#createPermission()', () => {
    it('should assign an id', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({ effect: PermissionEffect.ALLOW, resource: '*', action: '*' });
      expect(permission.id).toBeTypeOf('string');
    });
    it('should assign a distinct v4 UUID, as uuid.v4() did', () => {
      const store = new MemoryStore();
      const make = () => store.createPermission({ effect: PermissionEffect.ALLOW, resource: '*', action: '*' }).id;
      const [a, b] = [make(), make()];
      expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(b).not.toBe(a);
    });
    it('should preserve the existing id', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({
        id: '1',
        effect: PermissionEffect.ALLOW,
        resource: '*',
        action: '*',
      });
      expect(permission.id).toBe('1');
    });
  });
  describe('#deletePermission()', () => {
    it('should delete permission', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({ effect: PermissionEffect.ALLOW, resource: '*', action: '*' });
      expect(store.getPermissionById(permission.id)).toBeDefined();
      store.deletePermission(permission.id);
      expect(store.getPermissionById(permission.id)).toBeUndefined();
    });
    it('should delete permission from role permissions', () => {
      const store = new MemoryStore();
      const permission: TPermission = { id: '1', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      store.addPermissionToRole('admin', permission);
      let rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(1);
      store.deletePermission('1');
      rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(0);
    });
  });
  describe('#replacePermission()', () => {
    it('should replace permission', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({
        id: '1',
        effect: PermissionEffect.ALLOW,
        resource: '*',
        action: '*',
      });
      expect(store.getPermissionById(permission.id)).toBe(permission);
      const newPermission = { id: '1', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      store.replacePermission(newPermission);
      expect(store.getPermissionById(permission.id)).toBe(newPermission);
    });
  });
  describe('#addPermissionToRole()', () => {
    it('should add an existing permission to role', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({
        id: '1',
        effect: PermissionEffect.ALLOW,
        resource: '*',
        action: '*',
      });
      store.addPermissionToRole('admin', permission.id);
      const rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(1);
      expect(rolePermissions[0].id).toBe('1');
    });
    it('should add a non existing permission to role', () => {
      const store = new MemoryStore();
      const permission = { id: '1', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      store.addPermissionToRole('admin', permission);
      const rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(1);
      expect(rolePermissions[0].id).toBe('1');
    });
    it('should register a permission without an id under the id it is assigned', () => {
      // The types require an id, but createPermission assigns one when it is missing and
      // JavaScript callers rely on that. 1.0.8 registered the role under `undefined`.
      const store = new MemoryStore();
      const permission = { effect: PermissionEffect.ALLOW, resource: '*', action: '*' } as TPermission;
      store.addPermissionToRole('admin', permission);
      const rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(1);
      expect(rolePermissions[0]).toBe(permission);
      expect(rolePermissions[0].id).toBeTypeOf('string');
    });
    it('should throw if permission does not exist', () => {
      const store = new MemoryStore();
      expect(() => {
        store.addPermissionToRole('admin', '1');
      }).toThrow(/permission/);
    });
    it('should add a second permission', () => {
      const store = new MemoryStore();
      const permission1 = { id: '1', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      const permission2 = { id: '2', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      store.addPermissionToRole('admin', permission1);
      let rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(1);
      store.addPermissionToRole('admin', permission2);
      rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(2);
    });
  });
  describe('#removePermissionFromRole()', () => {
    it('should remove permission from role', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({
        id: '1',
        effect: PermissionEffect.ALLOW,
        resource: '*',
        action: '*',
      });
      store.addPermissionToRole('admin', permission.id);
      store.removePermissionFromRole('admin', permission.id);
      const rolePermissions = store.getPermissionsForRole('admin');
      expect(rolePermissions).toHaveLength(0);
    });
    it('should not throw if permission does not belong to role', () => {
      const store = new MemoryStore();
      const permission = store.createPermission({
        id: '1',
        effect: PermissionEffect.ALLOW,
        resource: '*',
        action: '*',
      });
      expect(() => {
        store.removePermissionFromRole('admin', permission);
      }).not.toThrow();
    });
  });
  describe('#addRoleToSubject()', () => {
    it('should add role to subject', () => {
      const subject = new TestSubject({ id: 1 });
      const store = new MemoryStore();
      store.addRoleToSubject(subject, 'admin');
      expect(store.getRolesForSubject(subject.getPrincipal())).toHaveLength(1);
    });
    it('should throw if subject does not exist', () => {
      const store = new MemoryStore();
      expect(() => {
        store.addRoleToSubject(1, 'admin');
      }).toThrow(/existing/);
    });
    it('should add a second role to subject', () => {
      const subject = new TestSubject({ id: 1 });
      const store = new MemoryStore();
      store.addRoleToSubject(subject, 'admin').addRoleToSubject(subject, 'employee');
      expect(store.getRolesForSubject(subject.getPrincipal())).toHaveLength(2);
    });
  });
  describe('#removeRoleFromSubject()', () => {
    it('should remove role from subject', () => {
      const subject = new TestSubject({ id: 1 });
      const store = new MemoryStore();
      store.addRoleToSubject(subject, 'admin').addRoleToSubject(subject, 'employee');
      store.removeRoleFromSubject(subject, 'admin');
      expect(store.getRolesForSubject(subject.getPrincipal())).toHaveLength(1);
    });
    it('should remove not throw if subject does not exists', () => {
      const store = new MemoryStore();
      const subject = new TestSubject({ id: 1 });
      expect(() => {
        store.removeRoleFromSubject(subject, 'admin');
      }).not.toThrow();
    });
  });
  describe('#getPermissionsForRole()', () => {
    it('should return the role permissions', () => {
      const store = new MemoryStore();
      const permission1 = { id: '1', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      const permission2 = { id: '2', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      store.addPermissionsToRole('admin', [permission1, permission2]);
      expect(store.getPermissionsForRole('admin')).toHaveLength(2);
    });
    it('should default to an empty list', () => {
      const store = new MemoryStore();
      expect(store.getPermissionsForRole('admin')).toHaveLength(0);
    });
  });
  describe('#getPermissionsForSubject()', () => {
    it('should find permissions for subject', () => {
      const subject = new TestSubject({ id: 1 });
      const store = new MemoryStore();
      const permission1 = { id: '1', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      const permission2 = { id: '2', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      store.addPermissionToRole('admin', permission1);
      store.addPermissionToRole('employee', permission2);
      store.addRoleToSubject(subject, 'admin');
      store.addRoleToSubject(subject, 'employee');
      const subjectPermissions = store.getPermissionsForSubject(subject);
      expect(subjectPermissions).toHaveLength(2);
      expect(subjectPermissions[0].id).toBe('1');
      expect(subjectPermissions[1].id).toBe('2');
    });
  });
  describe('#getRolesForSubject()', () => {
    it('should return the subject roles', () => {
      const subject = new TestSubject({ id: 1 });
      const store = new MemoryStore();
      store.createSubject(subject);
      store.addRoleToSubject(1, 'admin');
      expect(store.getRolesForSubject(subject)).toStrictEqual(['admin']);
    });
    it('should return an empty list', () => {
      const subject = new TestSubject({ id: 1 });
      const store = new MemoryStore();
      store.createSubject(subject);
      expect(store.getRolesForSubject(subject)).toStrictEqual([]);
    });
  });
  describe('#deleteSubject()', () => {
    it('should delete subject', () => {
      const store = new MemoryStore();
      const subject = new TestSubject({ id: 1 });
      store.createSubject(subject);
      expect(store.getSubjects()).toHaveLength(1);
      store.deleteSubject(subject);
      expect(store.getSubjects()).toHaveLength(0);
    });
  });
  describe('#getPermissions()', () => {
    it('should list all permissions', () => {
      const store = new MemoryStore();
      const permission1 = { id: '1', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      const permission2 = { id: '2', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      store.createPermission(permission1);
      store.createPermission(permission2);
      expect(store.getPermissions()).toHaveLength(2);
    });
  });
  describe('#getSubjectByPrincipal()', () => {
    it('should retrieve subject by principal', () => {
      const store = new MemoryStore();
      const subject = new TestSubject({ id: 1 });
      store.createSubject(subject);
      expect(store.getSubjectByPrincipal(1)).toBe(subject);
    });
  });
});
