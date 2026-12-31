/**
 * Extending ConditionModifiersManager: a manager that counts `null` as a
 * non-existing value, so `…IfExists` modifiers skip it as they skip `undefined`.
 *
 * This used to live in `examples/` as a script nothing ran.
 */
import { describe, expect, it } from 'vitest';
import { AccessControl, ConditionModifiersManager, MemoryStore, PermissionEffect, Subject } from '../../src';

class CustomConditionModifierManager extends ConditionModifiersManager {
  protected exists(value: unknown): boolean {
    return value !== undefined && value !== null;
  }
}

class UserSubject extends Subject<{ id: number }> {
  public getPrincipal(): string | number {
    return this.get('id');
  }
}

function setup(conditionModifierHandlerManager?: ConditionModifiersManager) {
  const store = new MemoryStore();
  const accessControl = new AccessControl({
    store,
    authorizerOptions: conditionModifierHandlerManager
      ? { conditionEvaluatorOptions: { conditionModifierHandlerManager } } // <- pass it as an option
      : undefined,
  });
  const user = new UserSubject({ id: 1 });

  store
    .addPermissionToRole('user', {
      id: 'PermID',
      effect: PermissionEffect.ALLOW,
      resource: 'bar',
      action: 'do',
      condition: {
        stringEquals: {
          forAllValuesIfExists: {
            foo: ['bar', 'baz', 'boo'],
          },
        },
      },
    })
    .addRoleToSubject(user, 'user');

  return { accessControl, user };
}

describe('custom condition modifiers manager example', () => {
  const { accessControl, user } = setup(new CustomConditionModifierManager());

  it('lets undefined pass', async () => {
    expect((await accessControl.authorize(user, 'bar', 'do', { foo: undefined })).isAllowed()).toBe(true);
  });

  it('lets null pass', async () => {
    expect((await accessControl.authorize(user, 'bar', 'do', { foo: null })).isAllowed()).toBe(true);
  });

  it('is what makes null pass — the default manager refuses it', async () => {
    const defaults = setup();
    expect((await defaults.accessControl.authorize(defaults.user, 'bar', 'do', { foo: null })).isAllowed()).toBe(false);
  });
});
