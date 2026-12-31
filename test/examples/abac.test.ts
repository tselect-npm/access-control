/**
 * An ABAC walkthrough over a real HTTP stack: an express app whose routes ask
 * the access control for a decision, exercised end to end with supertest.
 *
 * This used to live in `examples/` as a script nothing ran. It is a test now so
 * that it cannot rot.
 */
import express, { type NextFunction, type Request, type Response } from 'express';
import supertest from 'supertest';
import { describe, expect, it } from 'vitest';
import { AccessControl, Keys, MemoryStore, PermissionEffect, Subject, WILD_CARD } from '../../src';

class UserSubject extends Subject<{ name: string }> {
  public getPrincipal() {
    return this.get('name');
  }
}

enum Role {
  ADMIN = 'admin',
  CUSTOMER = 'customer',
}

interface ICustomRequest extends Request {
  subject: UserSubject;
}

const app = express();
app.use(express.json());

const store = new MemoryStore();
const accessControl = new AccessControl({ store });

const john = new UserSubject({ name: 'john' });
const brian = new UserSubject({ name: 'brian' });

store
  .addPermissionToRole(Role.ADMIN, {
    id: 'AdminPolicy',
    effect: PermissionEffect.ALLOW,
    resource: '*',
    action: '*',
  })
  .addPermissionToRole(Role.CUSTOMER, {
    id: 'CustomerCreatePostPolicy',
    effect: PermissionEffect.ALLOW,
    resource: 'posts',
    action: 'create',
    returnedAttributes: ['title', 'content', 'user_id'],
    condition: {
      stringEquals: {
        forAllValues: {
          bodyAttributes: ['title', 'content', 'tags.[].name'],
        },
      },
    },
  })
  .addPermissionToRole(Role.CUSTOMER, {
    id: 'CustomerUpdatePostPolicyNullContent',
    effect: PermissionEffect.ALLOW,
    resource: 'posts',
    action: 'update',
    condition: {
      null: {
        simpleValue: {
          'body.content': 'true',
        },
      },
    },
  })
  .addPermissionToRole(Role.CUSTOMER, {
    id: 'CustomerListPostPolicy',
    effect: PermissionEffect.ALLOW,
    resource: 'posts',
    action: 'list',
    customData: { businessRule: 'rule1' },
    condition: {
      numberLowerThanEquals: {
        simpleValueIfExists: {
          'query.limit': '100',
        },
      },
    },
  })
  .addRoleToSubject(john, Role.ADMIN)
  .addRoleToSubject(brian, Role.CUSTOMER);

// Simple/fake authentication middleware that creates a subject from the headers.
function authenticate(req: Request, _res: Response, next: NextFunction) {
  (req as ICustomRequest).subject = new UserSubject({ name: req.get('x-me') as string });
  next();
}

// POST /posts lets users create posts.
app.post('/posts', authenticate, async (req: Request, res: Response) => {
  const { body, subject } = req as ICustomRequest;

  // Pass the body's attribute paths so the access control can check which properties it contains.
  const access = await accessControl.authorize(subject, 'posts', 'create', { bodyAttributes: Keys.list(body) });

  if (access.isAllowed()) {
    // Default the author to the caller, i.e. when Brian creates a post.
    if (!body.user_id) {
      body.user_id = subject.getPrincipal();
    }

    // Some sensitive data, for the purpose of this example.
    body.sensitive_data = 'foo';

    // Filter the response with the returnedAttributes stored on the permission.
    // No returned attributes means the caller is an admin: return everything.
    res.status(201).json(Keys.filter(body, access.getReturnedAttributes() || WILD_CARD));
  } else {
    res.status(403).end();
  }
});

app.get('/posts', authenticate, async (req: Request, res: Response) => {
  const { subject } = req as ICustomRequest;
  // Express 5's req.query is a getter, so build the environment rather than mutating it.
  const query: Record<string, unknown> = { ...req.query };
  if (typeof query.limit === 'string') {
    query.limit = Number.parseInt(query.limit, 10);
  }

  const access = await accessControl.authorize(subject, 'posts', 'list', { query });

  if (access.isAllowed()) {
    if (access.getCustomData()) {
      res.status(200).json(access.getCustomData());
    } else {
      res.status(200).end();
    }
  } else {
    res.status(403).end();
  }
});

app.patch('/posts/:id', authenticate, async (req: Request, res: Response) => {
  const { body, subject } = req as ICustomRequest;

  const access = await accessControl.authorize(subject, 'posts', 'update', { body });

  res.status(access.isAllowed() ? 200 : 403).end();
});

describe('ABAC example', () => {
  it('lets an admin create a post on behalf of someone else, and returns the sensitive data', async () => {
    await supertest(app)
      .post('/posts')
      .set('x-me', 'john')
      .send({ title: 'foo', content: 'bar', user_id: 'brian' })
      .expect(201, { title: 'foo', content: 'bar', user_id: 'brian', sensitive_data: 'foo' });
  });

  it('lets a customer create a post for themselves, without the sensitive data', async () => {
    await supertest(app)
      .post('/posts')
      .set('x-me', 'brian')
      .send({ title: 'foo', content: 'bar', tags: [{ name: 'foo' }] })
      .expect(201, { title: 'foo', content: 'bar', user_id: 'brian' });
  });

  it('does not let a customer create a post on behalf of someone else', async () => {
    await supertest(app)
      .post('/posts')
      .set('x-me', 'brian')
      .send({ title: 'foo', content: 'bar', user_id: 'john' })
      .expect(403);
  });

  it('authorizes a listing without a limit, and returns the custom data', async () => {
    const response = await supertest(app).get('/posts').set('x-me', 'brian').expect(200);
    expect(response.body).toStrictEqual({ businessRule: 'rule1' });
  });

  it('authorizes a listing with a limit under 100', async () => {
    await supertest(app).get('/posts').set('x-me', 'brian').query({ limit: 20 }).expect(200);
  });

  it('refuses a listing with a limit over 100', async () => {
    await supertest(app).get('/posts').set('x-me', 'brian').query({ limit: 110 }).expect(403);
  });

  it('lets a customer erase the content', async () => {
    await supertest(app).patch('/posts/1').set('x-me', 'brian').send({ content: null }).expect(200);
  });

  it('does not let a customer modify the content', async () => {
    await supertest(app).patch('/posts/1').set('x-me', 'brian').send({ content: 'forbidden' }).expect(403);
  });
});
