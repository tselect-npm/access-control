/**
 * Executes the README: every code example runs, and every result it states is asserted.
 *
 * Where a block is plain data (the condition operator/modifier examples, the `can()` result lines, the
 * `returnedAttributes` permissions, the MemoryStore method list, the `IStore`/`TPermission` shapes) it is parsed out of
 * README.md at test time, so the docs cannot drift from what is tested. Where a block needs TypeScript (classes, enums,
 * typed permissions) it is transcribed below, so `pnpm typecheck` compiles it too. Express handlers are exercised by
 * making the same `accessControl` / `Keys` calls they make.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type {
  IAccess,
  IAccessAuthorizer,
  IAccessControl,
  IConditionEvaluation,
  IConditionEvaluator,
  IConditionModifiersManager,
  IConditionOperatorsManager,
  IStore,
  ISubject,
  TAccessConstructorOptions,
  TAccessControlManagerConstructorOptions,
  TAccessJournal,
  TAccessJournalEntry,
  TAccessJSON,
  TAction,
  TEnvironment,
  TPermission,
  TPermissionCondition,
  TPermissionConditionOperatorDescription,
  TPermissionEffect,
  TPermissionOrId,
  TResource,
  TSubjectOrPrincipal,
} from '../src';
import * as pkg from '../src';
import {
  Access,
  AccessAuthorizer,
  AccessControl,
  anyImplies,
  BANG,
  ConditionEvaluator,
  ConditionModifier,
  ConditionOperator,
  ConditionOperatorsManager,
  DecisionCode,
  implies,
  Keys,
  MemoryStore,
  PermissionEffect,
  RESOURCE_PARTS_SEPARATOR,
  Subject,
  UNWIND,
  WILD_CARD,
} from '../src';

const README = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const readSource = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** The README between `start` (a heading) and the next heading of the same or a higher level. */
function section(start: string): string {
  const from = README.indexOf(start);
  expect(from, `README section "${start}"`).toBeGreaterThanOrEqual(0);
  const level = (start.match(/^#+/) as RegExpMatchArray)[0].length;
  const rest = README.slice(from + start.length);
  const next = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  return start + (next === -1 ? rest : rest.slice(0, next));
}

type TFence = { lang: string; code: string; heading: string; offset: number };

/** Every fenced block in `text`, with the heading it sits under. */
function fences(text: string): TFence[] {
  const result: TFence[] = [];
  for (const match of text.matchAll(/^```(\w*)\n([\s\S]*?)^```$/gm)) {
    const offset = match.index ?? 0;
    const headings = text.slice(0, offset).match(/^#+ .*$/gm) ?? [];
    result.push({ lang: match[1], code: match[2], heading: headings[headings.length - 1] ?? '', offset });
  }
  return result;
}

/** Evaluates a JS expression lifted from the README, with `scope` in reach. */
function evaluate<T>(expression: string, scope: Record<string, unknown> = {}): T {
  return new Function(...Object.keys(scope), `return (${expression});`)(...Object.values(scope)) as T;
}

/** Backticked names in a heading: "##### `numberGreaterThan` / `numberGreaterThanEquals`" → both. */
const backticked = (text: string) => Array.from(text.matchAll(/`(\w+)`/g), (m) => m[1]);

// ---------------------------------------------------------------------------------------------------------------------
// Usage: "Simple role based access control"
// ---------------------------------------------------------------------------------------------------------------------

enum Role {
  CUSTOMER = 'customer',
  ADMIN = 'admin',
}

interface IPost {
  id: number;
  title: string;
  content: string;
  created_by: number;
  created_at: Date;
  updated_at: Date;
}

class UserSubject extends Subject<{ id: number }> {
  public getPrincipal() {
    return this.get('id');
  }

  // Note: you can perfectly add custom methods here
}

/** The RBAC walkthrough, block by block. */
function rbac() {
  const store = new MemoryStore();
  const accessControl = new AccessControl({ store });

  const customer = new UserSubject({ id: 1 });
  const admin = new UserSubject({ id: 2 });

  store
    .addPermissionToRole(Role.CUSTOMER, {
      // Limited power for customers
      id: 'CustomerPostsPolicy',
      effect: PermissionEffect.ALLOW,
      resource: 'posts',
      action: ['create', 'read'],
    })
    .addPermissionToRole(Role.ADMIN, {
      // Full power for admins
      id: 'AdminPolicy',
      effect: PermissionEffect.ALLOW,
      resource: '*',
      action: '*',
    })
    .addRoleToSubject(customer, Role.CUSTOMER)
    .addRoleToSubject(admin, Role.ADMIN);

  return { store, accessControl, customer, admin };
}

/** The ABAC permissions, added to `store`. */
function addAbacPermissions(store: MemoryStore) {
  store
    .addPermissionToRole(Role.CUSTOMER, {
      id: 'CustomerCreatePostPolicy',
      effect: PermissionEffect.ALLOW,
      resource: 'posts',
      action: 'create',
      condition: {
        stringEquals: {
          forAllValues: {
            bodyAttributes: ['title', 'content'],
          },
        },
      },
    })
    .addPermissionToRole(Role.ADMIN, {
      id: 'AdminPolicy',
      effect: PermissionEffect.ALLOW,
      resource: '*',
      action: '*',
    });
}

/** A fresh store holding only `permissions`, with the customer and admin subjects assigned their roles. */
function freshStore(...permissions: [Role, TPermission][]) {
  const store = new MemoryStore();
  const accessControl = new AccessControl({ store });
  const customer = new UserSubject({ id: 1 });
  const admin = new UserSubject({ id: 2 });
  for (const [role, permission] of permissions) {
    store.addPermissionToRole(role, permission);
  }
  store.addRoleToSubject(customer, Role.CUSTOMER).addRoleToSubject(admin, Role.ADMIN);
  return { store, accessControl, customer, admin };
}

const ADMIN_POLICY: TPermission = { id: 'AdminPolicy', effect: PermissionEffect.ALLOW, resource: '*', action: '*' };

describe('README: Usage', () => {
  describe('Simple role based access control', () => {
    it("declares permissions with effect: 'allow', which TPermission accepts as well as the enum", async () => {
      expect(section('### Simple role based access control')).toMatch(/effect: 'allow',/);
      const asString: TPermission = { id: 's', effect: 'allow', resource: 'posts', action: 'read' };
      const asEnum: TPermission = { id: 'e', effect: PermissionEffect.ALLOW, resource: 'posts', action: 'read' };
      const denied: TPermission = { id: 'd', effect: 'deny', resource: 'posts', action: 'read' };
      const accessControl = new AccessControl({ store: { getPermissionsForSubject: () => [asString, asEnum] } });
      expect(await accessControl.can(new UserSubject({ id: 1 }), 'posts', 'read')).toBe(true);
      const denying = new AccessControl({ store: { getPermissionsForSubject: () => [asEnum, denied] } });
      expect(await denying.can(new UserSubject({ id: 1 }), 'posts', 'read')).toBe(false);
      // @ts-expect-error -- anything else is still rejected
      const invalid: TPermission = { id: 'x', effect: 'maybe', resource: 'posts', action: 'read' };
      expect(invalid.effect).toBe('maybe');
    });

    it('answers every `can()` line with the result its comment states', async () => {
      const { accessControl, customer, admin } = rbac();
      const subjects: Record<string, UserSubject> = { customer, admin };
      const lines = Array.from(
        section('### Simple role based access control').matchAll(
          /^await accessControl\.can\((\w+), '([^']+)', '([^']+)'\); \/\/ (true|false)$/gm,
        ),
      );
      expect(lines).toHaveLength(3);
      for (const [line, subject, resource, action, expected] of lines) {
        expect(await accessControl.can(subjects[subject], resource, action), line).toBe(expected === 'true');
      }
    });

    it('identifies a subject by the principal getPrincipal() returns', () => {
      const { store, customer } = rbac();
      expect(customer.getPrincipal()).toBe(1);
      expect(store.getSubjectByPrincipal(1)).toBe(customer);
      expect(store.getRolesForSubject(customer)).toEqual([Role.CUSTOMER]);
    });
  });

  describe('Simple attribute based access control', () => {
    it('lets a customer create a post only with the attributes the condition lists', async () => {
      const { store, accessControl, customer, admin } = freshStore();
      addAbacPermissions(store);

      const allowed: Partial<IPost> = { title: 'Hello', content: 'World' };
      const extra: Partial<IPost> = { title: 'Hello', content: 'World', created_by: 3 };

      expect(Keys.list(allowed)).toEqual(['title', 'content']);
      expect(await accessControl.can(customer, 'posts', 'create', { bodyAttributes: Keys.list(allowed) })).toBe(true);
      expect(await accessControl.can(customer, 'posts', 'create', { bodyAttributes: ['title'] })).toBe(true);
      expect(await accessControl.can(customer, 'posts', 'create', { bodyAttributes: Keys.list(extra) })).toBe(false);

      // "For an admin user, since no attributes condition has been defined in the permission, any body will be
      // authorized."
      expect(await accessControl.can(admin, 'posts', 'create', { bodyAttributes: Keys.list(extra) })).toBe(true);
    });

    it('is overridden by the unconditional RBAC permission if both are kept, as the README warns', async () => {
      const { store, accessControl, customer } = rbac();
      addAbacPermissions(store);
      const bodyAttributes = ['title', 'content', 'created_by'];
      expect(await accessControl.can(customer, 'posts', 'create', { bodyAttributes })).toBe(true);
      expect(section('### Simple attribute based access control')).toContain('in a fresh store');
    });

    it('names an operator, a modifier and an attribute that exist', () => {
      const block = section('### Simple attribute based access control');
      for (const operator of ['dateEquals', 'numberGreaterThan', 'bool', 'stringNotEquals']) {
        expect(block).toContain(`\`${operator}\``);
        expect(Object.values(ConditionOperator)).toContain(operator);
      }
      for (const modifier of ['forAllValues', 'simpleValue', 'simpleValueIfExists']) {
        expect(Object.values(ConditionModifier)).toContain(modifier);
      }
    });
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Condition operators and modifiers: parsed from the README and evaluated as written.
// ---------------------------------------------------------------------------------------------------------------------

type TConditionBlock = {
  heading: string;
  kind: 'operator' | 'modifier';
  condition: TPermissionCondition;
  environments: { name: string; comment: string; environment: TEnvironment }[];
  /** Set when the block does not run as written. */
  error?: unknown;
};

const operatorsSection = section('### Condition operators');
const modifiersSection = section('### Condition modifiers');

function parseConditionBlocks(text: string, kind: TConditionBlock['kind']): TConditionBlock[] {
  return fences(text)
    .filter((fence) => fence.code.includes('const condition'))
    .map((fence) => {
      const names = Array.from(fence.code.matchAll(/^const (\w+) =/gm), (m) => m[1]);
      // Runs the block as written: a redeclared `const` is a SyntaxError here, as it would be for a reader.
      let values: Record<string, unknown> = {};
      let error: unknown;
      try {
        values = new Function(`${fence.code}\nreturn { ${names.join(', ')} };`)() as Record<string, unknown>;
      } catch (err) {
        error = err;
      }
      const environments = fence.code
        .split(/^(?=const )/m)
        .filter((chunk) => chunk.startsWith('const ') && !chunk.startsWith('const condition '))
        .map((chunk) => {
          const name = (chunk.match(/^const (\w+)/) as RegExpMatchArray)[1];
          const comment = (chunk.match(/\/\/ (.*)$/m) ?? ['', ''])[1];
          return { name, comment, environment: values[name] as TEnvironment };
        });
      return { heading: fence.heading, kind, condition: values.condition as TPermissionCondition, environments, error };
    });
}

const conditionBlocks = [
  ...parseConditionBlocks(operatorsSection, 'operator'),
  ...parseConditionBlocks(modifiersSection, 'modifier'),
];

describe('README: Condition operators and modifiers', () => {
  const evaluator = new ConditionEvaluator();

  it('finds every example block, each with environments that pass and fail', () => {
    expect(conditionBlocks.filter((block) => block.kind === 'operator')).toHaveLength(14);
    expect(conditionBlocks.filter((block) => block.kind === 'modifier')).toHaveLength(6);
    const all = conditionBlocks.flatMap((block) => block.environments);
    expect(all.filter((env) => env.name.startsWith('ok'))).toHaveLength(30);
    expect(all.filter((env) => env.name.startsWith('nok'))).toHaveLength(40);
    for (const block of conditionBlocks) {
      expect(
        block.environments.some((env) => env.name.startsWith('ok')),
        `${block.heading} has an ok*`,
      ).toBe(true);
      expect(
        block.environments.some((env) => env.name.startsWith('nok')),
        `${block.heading} has a nok*`,
      ).toBe(true);
      for (const env of block.environments) {
        expect(env.name, block.heading).toMatch(/^n?ok\d*$/);
      }
    }
  });

  it('documents every operator and every modifier', () => {
    const operatorHeadings = conditionBlocks.filter((b) => b.kind === 'operator').flatMap((b) => backticked(b.heading));
    expect([...operatorHeadings].sort()).toEqual(Object.values(ConditionOperator).sort());

    const modifierHeadings = conditionBlocks.filter((b) => b.kind === 'modifier').flatMap((b) => backticked(b.heading));
    expect([...modifierHeadings].sort()).toEqual(Object.values(ConditionModifier).sort());

    // "We support 6 modifiers:" and the list that follows.
    expect(modifiersSection).toContain('We support 6 modifiers');
    const listed = Array.from(modifiersSection.matchAll(/^- `(\w+)`$/gm), (m) => m[1]);
    expect(listed.sort()).toEqual(Object.values(ConditionModifier).sort());
  });

  for (const block of conditionBlocks) {
    describe(block.heading, () => {
      it('runs as written', () => {
        expect(block.error).toBeUndefined();
      });

      it('uses the operator and modifier its heading names', () => {
        const [operator] = Object.keys(block.condition);
        const [modifier] = Object.keys(block.condition[operator as ConditionOperator] as object);
        expect(backticked(block.heading)).toContain(block.kind === 'operator' ? operator : modifier);
      });

      for (const { name, comment, environment } of block.environments) {
        const shouldPass = name.startsWith('ok');
        it(`${name} ${shouldPass ? 'passes' : 'fails'}: ${comment}`, () => {
          // The comment and the variable name have to agree on the outcome.
          expect(comment).toMatch(shouldPass ? /^This will pass/ : /^This won't pass/);
          expect(evaluator.evaluate(block.condition, environment).succeeded()).toBe(shouldPass);
        });
      }

      // "`numberGreaterThan` / `numberGreaterThanEquals`": what passes the strict operator passes the lenient one.
      const [strict, lenient] = backticked(block.heading);
      if (lenient === `${strict}Equals`) {
        it(`ok* environments also pass ${lenient}`, () => {
          const condition = { [lenient]: block.condition[strict as ConditionOperator] } as TPermissionCondition;
          for (const { name, environment } of block.environments.filter((env) => env.name.startsWith('ok'))) {
            expect(evaluator.evaluate(condition, environment).succeeded(), name).toBe(true);
          }
        });
      }
    });
  }
});

// ---------------------------------------------------------------------------------------------------------------------
// Condition variables
// ---------------------------------------------------------------------------------------------------------------------

describe('README: Condition variables', () => {
  const permission: TPermission = {
    id: 'CustomerUpdateInformationPolicy',
    effect: PermissionEffect.ALLOW,
    resource: 'users',
    action: 'update',
    condition: {
      numberEquals: {
        simpleValue: {
          'params.id': '{{{subject.id}}}', // This will be evaluated at runtime
        },
      },
    },
  };

  /** What the PATCH /users/:id handler does with `req.params` and the subject. */
  const patch = (accessControl: AccessControl, subject: UserSubject, params: { id: string }) =>
    accessControl.can(subject, 'users', 'update', {
      params: { id: Number(params.id) },
      subject: { id: subject.get('id') },
    });

  it('lets a customer update only their own user, and an admin any user', async () => {
    const { accessControl, customer, admin } = freshStore([Role.CUSTOMER, permission], [Role.ADMIN, ADMIN_POLICY]);
    expect(await patch(accessControl, customer, { id: '1' })).toBe(true);
    expect(await patch(accessControl, customer, { id: '2' })).toBe(false);
    expect(await patch(accessControl, admin, { id: '1' })).toBe(true);
    expect(await patch(accessControl, admin, { id: '99' })).toBe(true);
  });

  it('checks the resource and action the permission is declared for, with the id cast to a number', async () => {
    const block = section('### Condition variables');
    expect(block).toContain("accessControl.can(subject, 'users', 'update', {");
    expect(block).toContain('params: { id: Number(req.params.id) },');
    expect(block).toContain("subject: { id: subject.get('id') },");

    const { accessControl, customer } = freshStore([Role.CUSTOMER, permission]);
    // What the README used to do: wrong resource/action, so the customer was never allowed.
    expect(await accessControl.can(customer, 'posts', 'create', { params: { id: 1 }, subject: { id: 1 } })).toBe(false);
    // Route params are strings, which numberEquals rejects: without the cast the customer is never allowed either.
    expect(await accessControl.can(customer, 'users', 'update', { params: { id: '1' }, subject: { id: 1 } })).toBe(
      false,
    );
    // And Subject has no toJSON(), which the README used to call.
    expect('toJSON' in customer).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Filtering returned attributes
// ---------------------------------------------------------------------------------------------------------------------

describe('README: Filtering returned attributes', () => {
  const posts = [
    { id: 1, title: 'A', content: 'a', created_by: 1, created_at: new Date(0), updated_at: new Date(0) },
    { id: 2, title: 'B', content: 'b', created_by: 2, created_at: new Date(0), updated_at: new Date(0) },
  ];

  it('declares permissions on the store, not an undefined `ac`', () => {
    expect(section('### Filtering returned attributes')).not.toMatch(/\bac\./);
  });

  it('validates the requested fields against the permission', async () => {
    const { accessControl, customer } = freshStore([
      Role.CUSTOMER,
      {
        id: 'CustomerReadPostPolicy',
        effect: PermissionEffect.ALLOW,
        resource: 'posts',
        action: 'read',
        condition: {
          stringEquals: {
            forAllValues: {
              fields: ['id', 'title', 'content', 'created_by'],
            },
          },
        },
      },
    ]);
    const fields = 'id,title,content'.split(',');
    expect((await accessControl.authorize(customer, 'posts', 'read', { fields })).isAllowed()).toBe(true);
    expect(
      (await accessControl.authorize(customer, 'posts', 'read', { fields: ['id', 'updated_at'] })).isAllowed(),
    ).toBe(false);
  });

  it('exposes returnedAttributes on the access, without using them to decide', async () => {
    const returnedAttributes = ['id', 'title', 'content', 'created_by'];
    const { accessControl, customer, admin } = freshStore(
      [
        Role.CUSTOMER,
        {
          id: 'CustomerReadPostPolicy',
          effect: PermissionEffect.ALLOW,
          resource: 'posts',
          action: 'read',
          returnedAttributes,
        },
      ],
      [Role.ADMIN, ADMIN_POLICY],
    );

    const access = await accessControl.authorize(customer, 'posts', 'read');
    expect(access.isAllowed()).toBe(true);
    expect(access.getReturnedAttributes()).toEqual(returnedAttributes);

    // "Depending on who's calling, the returned attributes might be undefined"
    const adminAccess = await accessControl.authorize(admin, 'posts', 'read');
    expect(adminAccess.isAllowed()).toBe(true);
    expect(adminAccess.getReturnedAttributes()).toBeUndefined();

    // "TSelect ... never uses returnedAttributes to determine access": even an empty list allows.
    const none = freshStore([
      Role.CUSTOMER,
      { id: 'Empty', effect: PermissionEffect.ALLOW, resource: 'posts', action: 'read', returnedAttributes: [] },
    ]);
    expect(await none.accessControl.can(none.customer, 'posts', 'read')).toBe(true);
  });

  it('filters the payload with Keys.filter(data, access.getReturnedAttributes())', async () => {
    expect(section('### Filtering returned attributes')).toContain(
      'Keys.filter(data, access.getReturnedAttributes());',
    );
    const returnedAttributes = ['id', 'title', 'content', 'created_by'];
    const { accessControl, customer, admin } = freshStore(
      [
        Role.CUSTOMER,
        {
          id: 'CustomerReadPostPolicy',
          effect: PermissionEffect.ALLOW,
          resource: 'posts',
          action: 'read',
          returnedAttributes,
        },
      ],
      [Role.ADMIN, ADMIN_POLICY],
    );

    const access = await accessControl.authorize(customer, 'posts', 'read');
    expect(Keys.filter(posts, access.getReturnedAttributes())).toEqual([
      { id: 1, title: 'A', content: 'a', created_by: 1 },
      { id: 2, title: 'B', content: 'b', created_by: 2 },
    ]);

    // A decisive permission with no returnedAttributes (the admin's) gives undefined, which returns nothing, like [].
    const adminAccess = await accessControl.authorize(admin, 'posts', 'read');
    expect(adminAccess.getReturnedAttributes()).toBeUndefined();
    expect(Keys.filter(posts, adminAccess.getReturnedAttributes())).toEqual([{}, {}]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Stores
// ---------------------------------------------------------------------------------------------------------------------

describe('README: Stores', () => {
  describe('The default MemoryStore', () => {
    it('lists exactly the public methods MemoryStore has', () => {
      const listed = Array.from(section('#### The default `MemoryStore`').matchAll(/^- `(\w+)\(\)`:/gm), (m) => m[1]);
      const actual = Object.getOwnPropertyNames(MemoryStore.prototype).filter((name) => name !== 'constructor');
      expect(listed).toHaveLength(18);
      expect([...listed].sort()).toEqual(actual.sort());
    });

    it('does what each method says', () => {
      const store = new MemoryStore();
      const subject = new UserSubject({ id: 7 });

      // createPermission: assigns an id when there is none, and overrides on the same id.
      const created = store.createPermission({ effect: PermissionEffect.ALLOW, resource: 'a', action: 'b' });
      expect(typeof created.id).toBe('string');
      store.createPermission({ id: 'p', effect: PermissionEffect.ALLOW, resource: 'a', action: 'b' });
      store.createPermission({ id: 'p', effect: PermissionEffect.DENY, resource: 'a', action: 'b' });
      expect(store.getPermissionById('p')?.effect).toBe(PermissionEffect.DENY);

      // replacePermission
      store.replacePermission({ id: 'p', effect: PermissionEffect.ALLOW, resource: 'c', action: 'd' });
      expect(store.getPermissionById('p')?.resource).toBe('c');

      // addPermissionToRole: creates a permission object it doesn't know; refuses an unknown id.
      store.addPermissionToRole('r', { id: 'q', effect: PermissionEffect.ALLOW, resource: 'e', action: 'f' });
      expect(store.getPermissionById('q')).toBeDefined();
      expect(() => store.addPermissionToRole('r', 'unknown')).toThrow('Not an existing permission: unknown.');

      // addPermissionsToRole / getPermissionsForRole / getPermissionsForRoles
      store.addPermissionsToRole('s', ['p', 'q']);
      expect(store.getPermissionsForRole('s').map((p) => p.id)).toEqual(['p', 'q']);
      expect(store.getPermissionsForRoles(['r', 's']).map((p) => p.id)).toEqual(['q', 'p', 'q']);

      // removePermissionFromRole
      store.removePermissionFromRole('s', 'q');
      expect(store.getPermissionsForRole('s').map((p) => p.id)).toEqual(['p']);

      // addRoleToSubject / getRolesForSubject / getPermissionsForSubject / removeRoleFromSubject
      store.addRoleToSubject(subject, 'r').addRoleToSubject(subject, 's');
      expect(store.getRolesForSubject(subject)).toEqual(['r', 's']);
      expect(store.getPermissionsForSubject(subject).map((p) => p.id)).toEqual(['q', 'p']);
      store.removeRoleFromSubject(subject, 'r');
      expect(store.getRolesForSubject(7)).toEqual(['s']);

      // deletePermission: also unassigns it.
      store.deletePermission('p');
      expect(store.getPermissionById('p')).toBeUndefined();
      expect(store.getPermissionsForRole('s')).toEqual([]);

      // getPermissions
      expect(store.getPermissions().map((p) => p.id)).toEqual([created.id, 'q']);

      // createSubject / getSubjects / getSubjectByPrincipal / deleteSubject
      const other = new UserSubject({ id: 8 });
      store.createSubject(other);
      expect(store.getSubjects()).toEqual([subject, other]);
      expect(store.getSubjectByPrincipal(8)).toBe(other);
      store.deleteSubject(8);
      expect(store.getSubjectByPrincipal(8)).toBeUndefined();
    });
  });

  describe('IStore and TPermission', () => {
    it('shows the IStore interface as src declares it', () => {
      const [block] = fences(section('#### Creating your own store by implementing the `IStore` interface'));
      const signature = (block.code.match(/^\s+(getPermissionsForSubject.*)$/m) as RegExpMatchArray)[1];
      expect(readSource('src/interfaces/store.ts')).toContain(signature);
    });

    it('accepts a synchronous or an asynchronous store', async () => {
      const permissions: TPermission[] = [ADMIN_POLICY];
      const sync: IStore = { getPermissionsForSubject: () => permissions };
      const async: IStore = { getPermissionsForSubject: async () => permissions };
      const subject = new UserSubject({ id: 1 });
      expect(await new AccessControl({ store: sync }).can(subject, 'x', 'y')).toBe(true);
      expect(await new AccessControl({ store: async }).can(subject, 'x', 'y')).toBe(true);
    });

    it('shows the TPermission fields src declares, with the same optionality', () => {
      const fields = (code: string) => Array.from(code.matchAll(/^ {2}(\w+\??):/gm), (m) => m[1]).sort();
      const [block] = fences(section('#### Creating your own store by implementing the `IStore` interface')).filter(
        (fence) => fence.code.includes('type TPermission'),
      );
      expect(fields(block.code)).toEqual(fields(readSource('src/types/permission.ts')));
      expect(fields(block.code)).toHaveLength(7);
      // The values TPermission's `effect` documents are PermissionEffect's.
      expect(Object.values(PermissionEffect).sort()).toEqual(['allow', 'deny']);
    });
  });

  describe('MongoDB example', () => {
    // A minimal stand-in for the `mongodb` driver's `Db`, implementing just enough of its query semantics: a field
    // matches a scalar if equal (or contained, for array fields); `{ $in: [...] }` matches if any value is in the
    // list; any other object is a literal, whole-value match, which is what Mongo does with `{ in: [...] }`.
    type TFilter = Record<string, unknown>;
    type Db = {
      collection(name: string): {
        findOne<T>(filter: TFilter, options?: { projection?: Record<string, 0 | 1> }): Promise<T | null>;
        find<T>(filter: TFilter): { toArray(): Promise<T[]> };
      };
    };

    const matches = (doc: Record<string, unknown>, filter: TFilter) =>
      Object.entries(filter).every(([field, expected]) => {
        const actual = doc[field];
        const values = Array.isArray(actual) ? actual : [actual];
        if (expected !== null && typeof expected === 'object' && '$in' in expected) {
          return values.some((value) => (expected.$in as unknown[]).includes(value));
        }
        if (expected !== null && typeof expected === 'object') {
          return JSON.stringify(actual) === JSON.stringify(expected);
        }
        return values.includes(expected);
      });

    const fakeDb = (collections: Record<string, Record<string, unknown>[]>): Db => ({
      collection: (name) => ({
        findOne: async <T>(filter: TFilter) =>
          (collections[name].find((doc) => matches(doc, filter)) ?? null) as T | null,
        find: <T>(filter: TFilter) => ({
          toArray: async () => collections[name].filter((doc) => matches(doc, filter)) as T[],
        }),
      }),
    });

    // The README's schemas.
    type TMongoPermission = {
      _id: string;
      effect: 'allow' | 'deny';
      resource: string | string[];
      action: string | string[];
      returnedAttributes?: string[];
      condition?: TPermissionCondition;
      roles: string[]; // Here we store the roles that get assigned the permission
    };

    type TUser = {
      _id: string;
      email: string;
      first_name: string;
      last_name: string;
      roles: string[]; // Here we store the user's roles
    };

    // The README's store, verbatim but for the Db type.
    interface IApplicationSubject extends ISubject<{ _id: string }> {}

    type TApplicationPermission = Omit<TPermission, 'id'> & {
      _id: string;
      roles: string[];
    };

    class MongoStore implements IStore {
      private db: Db;

      public constructor(db: Db) {
        this.db = db;
      }

      public async getPermissionsForSubject(subject: IApplicationSubject): Promise<TPermission[]> {
        const userId = subject.get('_id');

        // First we find the user in order to get their roles.
        const user = await this.db.collection('users').findOne<{ roles: string[] }>(
          {
            _id: userId,
          },
          {
            projection: { roles: 1 },
          },
        );

        if (!user) {
          throw new Error(`Unknown user: ${userId}.`);
        }

        // Then we find the permissions that correspond to those roles.
        const permissions = await this.db
          .collection('permissions')
          .find<TApplicationPermission>({
            roles: { $in: user.roles },
          })
          .toArray();

        // That's it! We only expose `_id` as the `id` TSelect identifies permissions by.
        return permissions.map(({ _id, roles, ...permission }) => ({ ...permission, id: _id }));
      }
    }

    class MongoSubject extends Subject<{ _id: string }> {
      public getPrincipal() {
        return this.get('_id');
      }
    }

    const users: TUser[] = [{ _id: 'u1', email: 'a@b.c', first_name: 'A', last_name: 'B', roles: ['customer'] }];
    const permissions: TMongoPermission[] = [
      { _id: 'p1', effect: 'allow', resource: 'posts', action: 'read', roles: ['customer', 'editor'] },
      { _id: 'p2', effect: 'allow', resource: '*', action: '*', roles: ['admin'] },
    ];
    const db = fakeDb({ users, permissions });

    it('queries the `roles` field the schema documents, with `$in`', () => {
      const block = section('##### MongoDB');
      expect(block).toContain('roles: { $in: user.roles },');
      expect(block).not.toContain('role: { in: user.roles }');
      // The README's old query matched nothing: there is no `role` field, and `{ in: ... }` is a literal value.
      return expect(
        db
          .collection('permissions')
          .find({ role: { in: ['customer'] } })
          .toArray(),
      ).resolves.toEqual([]);
    });

    it("returns the user's permissions, identified by `id`", async () => {
      const store = new MongoStore(db);
      expect(await store.getPermissionsForSubject(new MongoSubject({ _id: 'u1' }))).toEqual([
        { id: 'p1', effect: 'allow', resource: 'posts', action: 'read' },
      ]);
      await expect(store.getPermissionsForSubject(new MongoSubject({ _id: 'u2' }))).rejects.toThrow(
        'Unknown user: u2.',
      );
    });

    it('drives AccessControl ("Then to use the store")', async () => {
      const store = new MongoStore(db);
      const accessControl = new AccessControl({ store });
      const access = await accessControl.authorize(new MongoSubject({ _id: 'u1' }), 'posts', 'read');
      expect(access.isAllowed()).toBe(true);
      expect(access.getJournal().map((entry) => entry.permissionId)).toEqual(['p1']);
      expect(await accessControl.can(new MongoSubject({ _id: 'u1' }), 'posts', 'delete')).toBe(false);
    });

    it('imports from the package root, not deep paths', () => {
      expect(section('##### MongoDB')).toContain(
        "import type { IStore, ISubject, TPermission } from '@tselect/access-control';",
      );
      expect(section('##### MongoDB')).not.toContain("from './interfaces/");
    });
  });

  it('has no empty "TODO" sections', () => {
    expect(README).not.toMatch(/^TODO$/m);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Returned attributes in depth: the permissions are parsed out of the README and run through AccessAuthorizer.
// ---------------------------------------------------------------------------------------------------------------------

type BlogPost = {
  id: number;
  title: string;
  content: string;
  author: {
    id: number;
    username: string;
    email: string;
    hobbies: string[];
  };
  comments: {
    id: number;
    content: string;
    author: {
      id: number;
      username: string;
      email: string;
      hobbies: string[];
    };
  }[];
};

describe('README: Returned attributes in depth', () => {
  const person = (id: number) => ({ id, username: `u${id}`, email: `u${id}@x.y`, hobbies: ['chess', 'go'] });
  const post: BlogPost = {
    id: 1,
    title: 'Title',
    content: 'Content',
    author: person(1),
    comments: [
      { id: 10, content: 'First', author: person(2) },
      { id: 11, content: 'Second', author: person(3) },
    ],
  };
  /** The post without the commenters' emails: what the whitelist, bang and `author.*` examples should all yield. */
  const withoutCommenterEmails = {
    ...post,
    comments: post.comments.map(({ author: { email: _email, ...author }, ...comment }) => ({ ...comment, author })),
  };

  const permissionFences = fences(section('### Returned attributes in depth')).filter((fence) =>
    fence.code.startsWith('const permission: TPermission = '),
  );
  const permissions = permissionFences.map((fence) =>
    evaluate<TPermission>(fence.code.replace('const permission: TPermission = ', '').replace(/;\s*$/, ''), {
      PermissionEffect,
    }),
  );
  /** Filters the post the way the README describes: through the access the permission yields. */
  const filterWith = (permission: TPermission) => {
    const access = new AccessAuthorizer().authorize('blog-posts', 'get-item', [permission]);
    expect(access.isAllowed()).toBe(true);
    return Keys.filter(post, access.getReturnedAttributes() || []);
  };

  it('finds the five example permissions', () => {
    expect(permissionFences.map((fence) => fence.heading)).toEqual([
      '#### Whitelist approach',
      '#### The `!` (bang) operator or the blacklist approach',
      '#### The `*` (wild card) operator',
      '#### The `*` (wild card) operator',
      '#### Arrays and the `[]` (unwind) operator',
    ]);
  });

  it('whitelist: hides the commenters emails and nothing else', () => {
    expect(filterWith(permissions[0])).toEqual(withoutCommenterEmails);
  });

  it('`!` operator: obtains the exact same result', () => {
    expect(permissions[1].returnedAttributes).toEqual(['!comments.[].author.email']);
    expect(filterWith(permissions[1])).toEqual(withoutCommenterEmails);
  });

  it('whitelist and blacklist cannot be combined', () => {
    expect(() => Keys.filter(post, ['id', '!title'])).toThrow('Cannot use both black and white list modes');
    // Including as `['*', '!...']`, which the README now warns against.
    expect(() => Keys.filter(post, ['*', '!comments.[].author.email'])).toThrow(
      'Cannot use both black and white list modes',
    );
  });

  it('`*`: returns everything (as a copy)', () => {
    expect(permissions[2].returnedAttributes).toBe('*');
    const result = filterWith(permissions[2]);
    expect(result).toEqual(post);
    expect(result).not.toBe(post);
  });

  it('`author.*`: same result as the whitelist, and only for the root author', () => {
    expect(filterWith(permissions[3])).toEqual(withoutCommenterEmails);
    expect(Keys.filter(post, ['author.*'])).toEqual({ author: post.author });
  });

  it('`comments.0.id`: an index matches nothing, so the comments are dropped', () => {
    expect(Keys.list(post)).toContain('comments.[].id');
    expect(Keys.list(post)).not.toContain('comments.0.id');
    expect(filterWith(permissions[4])).toEqual({ id: 1, title: 'Title', content: 'Content', author: post.author });
  });

  it('trimming the array first returns only the first comment', () => {
    const [whitelist] = permissions;
    expect(section('### Returned attributes in depth')).toContain(
      'Keys.filter({ ...post, comments: post.comments.slice(0, 1) }, returnedAttributes)',
    );
    const returnedAttributes = whitelist.returnedAttributes as string[];
    expect(Keys.filter({ ...post, comments: post.comments.slice(0, 1) }, returnedAttributes)).toEqual({
      ...withoutCommenterEmails,
      comments: withoutCommenterEmails.comments.slice(0, 1),
    });
  });

  it('type-checks the permissions as TPermission', () => {
    // A transcription of the `*` example: '*' (not just string[]) is a valid returnedAttributes.
    const permission: TPermission = {
      id: 'User:BlogPost:GetItem',
      resource: 'blog-posts',
      action: 'get-item',
      effect: PermissionEffect.ALLOW,
      returnedAttributes: '*',
    };
    expect(permission).toEqual(permissions[2]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------------------------------------------------

describe('README: API', () => {
  const api = section('## API');
  const allow = (id: string, extra: Partial<TPermission> = {}): TPermission => ({
    id,
    effect: PermissionEffect.ALLOW,
    resource: 'posts',
    action: 'read',
    ...extra,
  });
  const deny = (id: string, extra: Partial<TPermission> = {}): TPermission => ({
    ...allow(id, extra),
    effect: PermissionEffect.DENY,
  });
  const failing: Partial<TPermission> = { condition: { bool: { simpleValue: { flag: 'true' } } } };
  const authorize = (permissions: TPermission[], resource = 'posts', environment: TEnvironment = { flag: false }) =>
    new AccessAuthorizer().authorize(resource, 'read', permissions, environment);

  it('names every runtime export of the package root', () => {
    const exported = Object.keys(pkg);
    expect(exported).toHaveLength(26);
    for (const name of exported) {
      expect(api, name).toContain(`\`${name}`);
    }
  });

  it('lists exactly the exported types', () => {
    const listed = (section('### Types').match(/`\w+`/g) ?? []).map((name) => name.slice(1, -1));
    const declared = Array.from(readSource('src/index.ts').matchAll(/^export type \{ ([^}]+) \}/gm), (m) =>
      m[1].split(',').map((name) => name.trim()),
    ).flat();
    expect([...listed].sort()).toEqual([...declared].sort());
    expect(listed).toHaveLength(23);
    expectTypeOf<TReadmeTypes>().toBeArray();
  });

  it('supports no deep imports, and ships ESM and CommonJS', () => {
    const manifest = JSON.parse(readSource('package.json'));
    expect(Object.keys(manifest.exports)).toEqual(['.', './package.json']);
    expect(Object.keys(manifest.exports['.'])).toEqual(['import', 'require']);
  });

  it('AccessControl: takes the options it documents, and forwards conditionEvaluatorOptions', async () => {
    const documented = backticked(
      (api.match(/new AccessControl\(\{ (.*) \}\)/) as RegExpMatchArray)[1].replace(/(\w+)\??/g, '`$1`'),
    );
    // Required<> with no excess properties: the keys of this literal are exactly the option names.
    const store = new MemoryStore();
    const options: Required<TAccessControlManagerConstructorOptions> = {
      store,
      authorizer: new AccessAuthorizer(),
      authorizerOptions: {},
    };
    expect(Object.keys(options).sort()).toEqual(documented.sort());

    class CaseInsensitiveOperators extends ConditionOperatorsManager {
      public stringEquals(conditionValue: string, environmentValue: unknown) {
        return super.stringEquals(conditionValue.toLowerCase(), String(environmentValue).toLowerCase());
      }
    }
    const subject = new UserSubject({ id: 1 });
    store
      .addRoleToSubject(subject, 'r')
      .addPermissionToRole('r', allow('p', { condition: { stringEquals: { simpleValue: { name: 'Bob' } } } }));
    const custom = new AccessControl({
      store,
      authorizerOptions: {
        conditionEvaluatorOptions: { conditionOperatorsHandlerManager: new CaseInsensitiveOperators() },
      },
    });
    expect(await custom.can(subject, 'posts', 'read', { name: 'BOB' })).toBe(true);
    expect(await new AccessControl({ store }).can(subject, 'posts', 'read', { name: 'BOB' })).toBe(false);

    // can() is authorize().isAllowed().
    const access = await custom.authorize(subject, 'posts', 'read', { name: 'bob' });
    expect(access.isAllowed()).toBe(await custom.can(subject, 'posts', 'read', { name: 'bob' }));
  });

  it('IAccess: reports each documented decision code', () => {
    expect(authorize([allow('a')]).getDecisionCode()).toBe(DecisionCode.EXPLICITLY_ALLOWED);
    expect(authorize([allow('a'), deny('d')]).getDecisionCode()).toBe(DecisionCode.EXPLICITLY_DENIED);
    expect(authorize([allow('a', { resource: 'users' })]).getDecisionCode()).toBe(
      DecisionCode.NO_RELEVANT_PERMISSION_FOUND,
    );
    expect(authorize([deny('d', failing)]).getDecisionCode()).toBe(DecisionCode.NO_EXPLICIT_ALLOW_PERMISSION_FOUND);
    expect(authorize([allow('a', failing)]).getDecisionCode()).toBe(DecisionCode.EXPLICIT_ALLOW_CONDITION_FAILED);
    expect(authorize([allow('a', failing)]).isDenied()).toBe(true);
  });

  it('IAccess: the decisive permission is the one that applied, else the last failing allow, else null', () => {
    expect(authorize([allow('a'), allow('b')]).getDecisivePermission()?.id).toBe('a');
    expect(authorize([allow('a', failing), allow('b', failing)]).getDecisivePermission()?.id).toBe('b');
    expect(authorize([allow('a', { resource: 'users' })]).getDecisivePermission()).toBeNull();
  });

  it('IAccess: returned attributes and custom data come from the decisive permission', () => {
    const access = authorize([allow('a', { returnedAttributes: ['id'], customData: { tier: 1 } })]);
    expect(access.getReturnedAttributes()).toEqual(['id']);
    expect(access.getCustomData()).toEqual({ tier: 1 });
  });

  it('IAccess: considered permissions are those that matched; the journal stops at the decisive one', () => {
    const access = authorize([allow('a1'), allow('a2', failing), deny('d1', failing), allow('other', { action: 'x' })]);
    expect(access.getConsideredPermissions().map((p) => p.id)).toEqual(['a1', 'a2', 'd1']);
    // Deny permissions first, then allow permissions until one applies: a2 is never evaluated.
    expect(access.getJournal().map((entry) => entry.permissionId)).toEqual(['d1', 'a1']);
    expect(access.getJournal()[0].conditionEvaluation.succeeded).toBe(false);
    expect(access.getJournal()[1].conditionEvaluation.succeeded).toBe(true);
  });

  it('IAccess: environment, resource, action, and the toJSON / Access.fromJSON round-trip', async () => {
    const accessControl = new AccessControl({ store: { getPermissionsForSubject: () => [allow('a')] } });
    const access: IAccess = await accessControl.authorize(new UserSubject({ id: 1 }), 'posts', 'read', { x: 1 });
    expect(access.getEnvironment()).toEqual({ x: 1 });
    expect(access.getResource()).toBe('posts');
    expect(access.getAction()).toBe('read');
    expect(access).toBeInstanceOf(Access);
    const copy = Access.fromJSON(access.toJSON());
    expect(copy.toJSON()).toEqual(access.toJSON());
    expect(copy.getResource()).toBe('posts');
    expect(copy.getAction()).toBe('read');
  });

  it('Subject: get, set and getPrincipal', () => {
    const subject = new UserSubject({ id: 1 });
    expect(subject.set('id', 2)).toBe(subject);
    expect(subject.get('id')).toBe(2);
    expect(subject.getPrincipal()).toBe(2);
  });

  it('Keys: list, filter, getValues and implies behave as documented', () => {
    const data = { a: 1, b: { c: 2 }, d: [{ e: 1 }, { e: 2, f: 3 }], g: [1, 2] };
    // "every leaf path, arrays of objects unwound as key.[].sub"
    expect(Keys.list(data)).toEqual(['a', 'b.c', 'd.[].e', 'd.[].f', 'g.[]']);

    // keep, or with `!` drop; a deep copy unless allowMutateData
    const kept = Keys.filter(data, ['b.c']);
    expect(kept).toEqual({ b: { c: 2 } });
    expect(Keys.filter(data, ['!b'])).toEqual({ a: 1, d: data.d, g: [1, 2] });
    expect(data.b).toEqual({ c: 2 });
    const mutable = { a: 1, b: 2 };
    expect(Keys.filter(mutable, ['a'], true)).toBe(mutable);
    expect(mutable).toEqual({ a: 1 });

    // "every value at path, flattened"
    expect(Keys.getValues(data, 'd.[].e')).toEqual([1, 2]);
    expect(Keys.getValues(data, 'g')).toEqual([1, 2]);

    expect(Keys.implies('author.*', 'author.email')).toBe(true);
    expect(Keys.implies('author', 'author.email')).toBe(true);
    expect(Keys.implies('author.id', 'author.email')).toBe(false);
  });

  it('implies/anyImplies compare whole strings; AccessAuthorizer applies them per `:` part', () => {
    expect(implies('*', 'posts:1')).toBe(true);
    expect(implies('posts:1', 'posts:1')).toBe(true);
    expect(implies('posts:*', 'posts:1')).toBe(false);
    expect(anyImplies(['users', 'posts'], 'posts')).toBe(true);
    expect(anyImplies(['users'], 'posts')).toBe(false);
    expect(authorize([allow('a', { resource: 'posts:*' })], 'posts:1').isAllowed()).toBe(true);
    expect(authorize([allow('a', { resource: 'posts:2' })], 'posts:1').isAllowed()).toBe(false);
  });

  it('Constants: the documented values', () => {
    expect([WILD_CARD, UNWIND, BANG, RESOURCE_PARTS_SEPARATOR]).toEqual(['*', '[]', '!', ':']);
    expect(api).toContain('`WILD_CARD` (`*`), `UNWIND` (`[]`), `BANG` (`!`), `RESOURCE_PARTS_SEPARATOR` (`:`)');
  });
});

// Every type the README lists under "### Types" is importable from the package root (checked by `pnpm typecheck`).
type TReadmeTypes = [
  IAccessControl,
  IAccess,
  IAccessAuthorizer,
  IStore,
  ISubject<object>,
  IConditionEvaluator,
  IConditionEvaluation,
  IConditionOperatorsManager,
  IConditionModifiersManager,
  TPermission,
  TPermissionEffect,
  TPermissionCondition,
  TPermissionConditionOperatorDescription,
  TPermissionOrId,
  TSubjectOrPrincipal,
  TResource,
  TAction,
  TEnvironment,
  TAccessJSON,
  TAccessJournal,
  TAccessJournalEntry,
  TAccessConstructorOptions,
  TAccessControlManagerConstructorOptions,
];
