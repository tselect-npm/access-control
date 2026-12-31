import { describe, expect, it } from 'vitest';

import { Access } from '../../src';
import { ConditionEvaluationResultCode } from '../../src/constants/condition-evaluation-result-code';
import { DecisionCode } from '../../src/constants/decision-code';
import { PermissionEffect } from '../../src/constants/permission-effect';
import type { TAccessJournalEntry } from '../../src/types/access-journal';
import type { TAccessJSON } from '../../src/types/access-json';
import type { TPermission } from '../../src/types/permission';

describe('Access', () => {
  describe('#getConsideredPermissions()', () => {
    it('should return considered permissions', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      const access = new Access({
        consideredPermissions: [permission],
        environment: {},
        resource: 'foo',
        action: 'bar',
      });
      expect(access.getConsideredPermissions()).toStrictEqual([permission]);
    });
  });
  describe('#getEnvironment()', () => {
    it('should return the environment', () => {
      const access = new Access({ consideredPermissions: [], environment: {}, resource: 'foo', action: 'bar' });
      expect(access.getEnvironment()).toStrictEqual({});
    });
  });
  describe('#allow()', () => {
    it('should allow access', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };
      const access = new Access({
        consideredPermissions: [permission],
        environment: {},
        resource: 'foo',
        action: 'bar',
      });
      access.allow(permission);
      expect(access.isAllowed()).toBe(true);
      expect(access.isDenied()).toBe(false);
      expect(access.isEvaluated()).toBe(true);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_ALLOWED);
      expect(access.getDecisivePermission()).toBe(permission);
    });
  });
  describe('#deny()', () => {
    it('should deny access', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      const access = new Access({
        consideredPermissions: [permission],
        environment: {},
        resource: 'foo',
        action: 'bar',
      });
      access.deny(DecisionCode.EXPLICITLY_DENIED, permission);
      expect(access.isAllowed()).toBe(false);
      expect(access.isDenied()).toBe(true);
      expect(access.isEvaluated()).toBe(true);
      expect(access.getDecisionCode()).toBe(DecisionCode.EXPLICITLY_DENIED);
      expect(access.getDecisivePermission()).toBe(permission);
    });
    it('should reset decisive permission', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      const access = new Access({
        consideredPermissions: [permission],
        environment: {},
        resource: 'foo',
        action: 'bar',
      });
      access.deny(DecisionCode.EXPLICITLY_DENIED, permission);
      access.deny(DecisionCode.NO_EXPLICIT_ALLOW_PERMISSION_FOUND);
      expect(access.getDecisivePermission()).toBe(null);
    });
  });
  describe('#logJournalEntry()', () => {
    it('should add an entry to the journal', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      const access = new Access({
        consideredPermissions: [permission],
        environment: {},
        resource: 'foo',
        action: 'bar',
      });
      const entry: TAccessJournalEntry = {
        permissionId: permission.id,
        conditionEvaluation: {
          succeeded: true,
          resultCode: ConditionEvaluationResultCode.SUCCESS,
          errorDetails: null,
          errorCode: null,
        },
      };
      access.logJournalEntry(entry);
      expect(access.getJournal()).toBeInstanceOf(Array);
      expect(access.getJournal()).toHaveLength(1);
      expect(access.getJournal()[0]).toBe(entry);
    });
  });
  describe('#toJSON()', () => {
    it('should return a JSON representation', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      const access = new Access({
        consideredPermissions: [permission],
        environment: {},
        resource: 'foo',
        action: 'bar',
      });
      const entry: TAccessJournalEntry = {
        permissionId: permission.id,
        conditionEvaluation: {
          succeeded: true,
          resultCode: ConditionEvaluationResultCode.SUCCESS,
          errorDetails: null,
          errorCode: null,
        },
      };
      access.logJournalEntry(entry);
      const json = access.toJSON();
      expect(Object.keys(json).sort()).toStrictEqual(
        [
          'allowed',
          'decisionCode',
          'decisivePermission',
          'environment',
          'consideredPermissions',
          'journal',
          'resource',
          'action',
        ].sort(),
      );
      expect(json.journal).toBeInstanceOf(Array);
      expect(json.journal).toHaveLength(1);
      expect(json.consideredPermissions).toBeInstanceOf(Array);
      expect(json.consideredPermissions).toHaveLength(1);
    });
  });
  describe('.fromJSON()', () => {
    it('should construct from a JSON representation', () => {
      const permission: TPermission = { id: 'perm', effect: PermissionEffect.DENY, resource: '*', action: '*' };
      const json: TAccessJSON = {
        allowed: true,
        resource: 'foo',
        action: 'bar',
        decisionCode: DecisionCode.EXPLICITLY_ALLOWED,
        decisivePermission: permission,
        consideredPermissions: [permission],
        environment: {},
        journal: [
          {
            permissionId: permission.id,
            conditionEvaluation: {
              succeeded: true,
              resultCode: ConditionEvaluationResultCode.SUCCESS,
              errorDetails: null,
              errorCode: null,
            },
          },
        ],
      };
      const access = Access.fromJSON(json);
      expect(access.isAllowed()).toBe(true);
      expect(access.getDecisivePermission()).toBeTypeOf('object');
      expect(access.getDecisionCode()).toStrictEqual(DecisionCode.EXPLICITLY_ALLOWED);
      expect(access.getConsideredPermissions()).toBeInstanceOf(Array);
      expect(access.getConsideredPermissions()).toHaveLength(1);
      expect(access.getJournal()).toBeInstanceOf(Array);
      expect(access.getJournal()).toHaveLength(1);
      expect(access.getResource()).toBe('foo');
      expect(access.getAction()).toBe('bar');
    });
  });
});
