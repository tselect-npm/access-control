import { describe, expect, it } from 'vitest';

import {
  AccessAuthorizer,
  DecisionCode,
  PermissionEffect,
  type TAction,
  type TPermission,
  type TResource,
} from '../../src';

class TestableAuthorizer extends AccessAuthorizer {
  public filterRelevantPermissions(resource: TResource, action: TAction, permissions: TPermission[]): TPermission[] {
    return super.filterRelevantPermissions(resource, action, permissions);
  }
}

describe('AccessAuthorizer', () => {
  describe('#filterRelevantPermissions()', () => {
    const permissions: TPermission[] = [
      { id: '1', effect: PermissionEffect.DENY, resource: 'tables:post', action: 'create' },
      { id: '2', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'read' },
      { id: '3', effect: PermissionEffect.ALLOW, resource: ['*'], action: 'count' },
      { id: '4', effect: PermissionEffect.DENY, resource: 'tables:user', action: ['count'] },
      { id: '5', effect: PermissionEffect.DENY, resource: ['tables:post:1'], action: ['read'] },
      { id: '6', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'create' },
      { id: '7', effect: PermissionEffect.DENY, resource: 'tables:post:3', action: 'create' },
    ];

    const authorizer = new TestableAuthorizer();

    it('Use case #1', () => {
      const relevant = authorizer.filterRelevantPermissions('tables:post', 'create', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['1', '6']);
    });

    it('Use case #2', () => {
      const relevant = authorizer.filterRelevantPermissions('tables', 'create', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['6']);
    });

    it('Use case #3', () => {
      const relevant = authorizer.filterRelevantPermissions('tables:user', 'count', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['3', '4']);
    });

    it('Use case #4', () => {
      const relevant = authorizer.filterRelevantPermissions('tables:post:1', 'read', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['2', '5']);
    });

    it('Use case #5', () => {
      const relevant = authorizer.filterRelevantPermissions('tables:post:1', 'create', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['1', '6']);
    });

    it('Use case #6', () => {
      const relevant = authorizer.filterRelevantPermissions('tables:foo', 'create', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['6']);
    });

    it('Use case #7', () => {
      const relevant = authorizer.filterRelevantPermissions('tables:post:3', 'create', permissions);
      const ids = relevant.map((perm) => perm.id);
      expect([...ids].sort()).toStrictEqual(['1', '6', '7']);
    });
  });

  describe('#authorize()', () => {
    const authorizer = new TestableAuthorizer();

    it('should explicitly deny when a deny and an allow both match', () => {
      const permissions: TPermission[] = [
        { id: '1', effect: PermissionEffect.DENY, resource: ['tables:post'], action: 'create' },
        { id: '2', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'read' },
        { id: '3', effect: PermissionEffect.ALLOW, resource: '*', action: 'count' },
        { id: '4', effect: PermissionEffect.DENY, resource: ['tables:user'], action: ['count'] },
        { id: '5', effect: PermissionEffect.DENY, resource: 'tables:post:1', action: 'read' },
        { id: '6', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'create' },
        { id: '7', effect: PermissionEffect.DENY, resource: 'tables:post:3', action: ['create'] },
      ];

      const access = authorizer.authorize('tables:post', 'create', permissions);
      expect(access.isAllowed()).toBe(false);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_DENIED);
      expect((<TPermission>access.getDecisivePermission()).id).toBe('1');
      expect([...access.getConsideredPermissions().map((perm) => perm.id)].sort()).toStrictEqual(['1', '6']);
    });

    it('should explicitly allow through a wildcard resource (tables:*)', () => {
      const permissions: TPermission[] = [
        { id: '1', effect: PermissionEffect.DENY, resource: ['tables:post'], action: 'create' },
        { id: '2', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'read' },
        { id: '3', effect: PermissionEffect.ALLOW, resource: '*', action: 'count' },
        { id: '4', effect: PermissionEffect.DENY, resource: ['tables:user'], action: ['count'] },
        { id: '5', effect: PermissionEffect.DENY, resource: 'tables:post:1', action: 'read' },
        { id: '6', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'create' },
        { id: '7', effect: PermissionEffect.DENY, resource: 'tables:post:3', action: ['create'] },
      ];

      const access = authorizer.authorize('tables:foo', 'create', permissions);
      expect(access.isAllowed()).toBe(true);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_ALLOWED);
      expect((<TPermission>access.getDecisivePermission()).id).toBe('6');
      expect([...access.getConsideredPermissions().map((perm) => perm.id)].sort()).toStrictEqual(['6']);
    });

    it('should explicitly allow through a match-all resource (*)', () => {
      const permissions: TPermission[] = [
        { id: '1', effect: PermissionEffect.DENY, resource: ['tables:post'], action: 'create' },
        { id: '2', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'read' },
        { id: '3', effect: PermissionEffect.ALLOW, resource: '*', action: 'count' },
        { id: '4', effect: PermissionEffect.DENY, resource: ['tables:user'], action: ['count'] },
        { id: '5', effect: PermissionEffect.DENY, resource: 'tables:post:1', action: 'read' },
        { id: '6', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'create' },
        { id: '7', effect: PermissionEffect.DENY, resource: 'tables:post:3', action: ['create'] },
      ];

      const access = authorizer.authorize('tables:foo', 'count', permissions);
      expect(access.isAllowed()).toBe(true);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_ALLOWED);
      expect((<TPermission>access.getDecisivePermission()).id).toBe('3');
      expect([...access.getConsideredPermissions().map((perm) => perm.id)].sort()).toStrictEqual(['3']);
    });

    it('should explicitly deny (array resource and action)', () => {
      const permissions: TPermission[] = [
        { id: '1', effect: PermissionEffect.DENY, resource: ['tables:post'], action: 'create' },
        { id: '2', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'read' },
        { id: '3', effect: PermissionEffect.ALLOW, resource: '*', action: 'count' },
        { id: '4', effect: PermissionEffect.DENY, resource: ['tables:user'], action: ['count'] },
        { id: '5', effect: PermissionEffect.DENY, resource: 'tables:post:1', action: 'read' },
        { id: '6', effect: PermissionEffect.ALLOW, resource: 'tables:*', action: 'create' },
        { id: '7', effect: PermissionEffect.DENY, resource: 'tables:post:3', action: ['create'] },
      ];

      const access = authorizer.authorize('tables:user', 'count', permissions);
      expect(access.isAllowed()).toBe(false);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_DENIED);
      expect((<TPermission>access.getDecisivePermission()).id).toBe('4');
      expect([...access.getConsideredPermissions().map((perm) => perm.id)].sort()).toStrictEqual(['3', '4']);
    });

    it('should deny because no relevant permissions', () => {
      const access = authorizer.authorize('tables:user', 'count', []);
      expect(access.isAllowed()).toBe(false);
      expect(access.getDecisionCode()).toBe(DecisionCode.NO_RELEVANT_PERMISSION_FOUND);
      expect(access.getConsideredPermissions()).toStrictEqual([]);
    });

    it('should explicitly deny because no deny condition matched', () => {
      const permissions: TPermission[] = [
        {
          id: '1',
          effect: PermissionEffect.DENY,
          resource: 'tables:post',
          action: 'create',
          condition: {
            numberGreaterThan: {
              simpleValue: {
                foo: '15',
              },
            },
          },
        },
      ];

      const access = authorizer.authorize('tables:post', 'create', permissions, { foo: 17 });
      expect(access.isAllowed()).toBe(false);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_DENIED);
      expect((<TPermission>access.getDecisivePermission()).id).toBe('1');
      expect(access.getConsideredPermissions().map((perm) => perm.id)).toStrictEqual(['1']);
    });

    it('should deny because no allow permission', () => {
      const permissions: TPermission[] = [
        {
          id: '1',
          effect: PermissionEffect.DENY,
          resource: 'tables:post',
          action: 'create',
          condition: {
            numberGreaterThan: {
              simpleValue: {
                foo: '15',
              },
            },
          },
        },
      ];

      const access = authorizer.authorize('tables:post', 'create', permissions, { foo: 12 });
      expect(access.isAllowed()).toBe(false);
      expect(access.getDecisionCode()).toBe(DecisionCode.NO_EXPLICIT_ALLOW_PERMISSION_FOUND);
      expect(access.getDecisivePermission()).toBe(null);
      expect(access.getConsideredPermissions().map((perm) => perm.id)).toStrictEqual(['1']);
    });

    it('should deny because allow condition failed', () => {
      const permissions: TPermission[] = [
        {
          id: '1',
          effect: PermissionEffect.ALLOW,
          resource: 'tables:post',
          action: 'create',
          condition: {
            numberGreaterThan: {
              simpleValue: {
                foo: '15',
              },
            },
          },
        },
      ];

      const access = authorizer.authorize('tables:post', 'create', permissions, { foo: 12 });
      expect(access.isAllowed()).toBe(false);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICIT_ALLOW_CONDITION_FAILED);
      expect((<TPermission>access.getDecisivePermission()).id).toBe('1');
      expect(access.getConsideredPermissions().map((perm) => perm.id)).toStrictEqual(['1']);
    });
  });
});
