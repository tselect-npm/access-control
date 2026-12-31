import { describe, expect, it } from 'vitest';

import { Keys } from '../../src';

const makePayload = () => ({
  id: 1,
  first_name: 'John',
  last_name: 'Doe',
  password: 'p@ssw0rd',
  password_reset_required: false,
  preferences: {
    email: { news: true, newPost: false },
    sms: { newComment: true },
  },
  posts: [
    {
      id: 1,
      title: 'RBAC',
      content: 'Lorem ipsum',
      comments: [
        {
          user_id: 3,
          content: 'Super cool',
        },
        {
          user_id: 18,
          content: 'Ugh?',
        },
        {
          user_id: 13,
        },
      ],
      self_comment: 'Do not disclose',
      rating: '**',
    },
    {
      id: 2,
      title: 'ABAC',
      content: 'Lorem ipsum',
      rating: '***',
      tags: ['acl', 'abac'],
    },
  ],
});

describe('AttributesUtil', () => {
  describe('#getValue()', () => {
    it('should retrieve first level value', () => {
      expect(Keys.getValues(makePayload(), 'last_name')).toStrictEqual(['Doe']);
    });
    it('should return nested value', () => {
      expect(Keys.getValues(makePayload(), 'preferences.email.news')).toStrictEqual([true]);
    });
    it('should return undefined for non existing deep value', () => {
      expect(Keys.getValues(makePayload(), 'preferences.foo.bar')).toStrictEqual([undefined]);
    });
    it('should return array values', () => {
      expect(Keys.getValues(makePayload(), 'posts.[].comments.[].content')).toStrictEqual([
        'Super cool',
        'Ugh?',
        undefined,
        undefined,
      ]);
    });
    it('should return primitive array values', () => {
      expect(Keys.getValues(makePayload(), 'posts.[].tags.[]')).toStrictEqual([undefined, 'acl', 'abac']);
    });
    it('should retrieve values from an array', () => {
      const payload = makePayload();
      expect(Keys.getValues([payload.posts[0], makePayload().posts[1]], 'comments.[].content')).toStrictEqual([
        'Super cool',
        'Ugh?',
        undefined,
        undefined,
      ]);
    });
  });
  describe('#filter()', () => {
    it('should keep first level property', () => {
      const filtered = Keys.filter(makePayload(), 'first_name');
      expect(filtered).toStrictEqual({ first_name: 'John' });
    });
    it('should keep multiple first level property', () => {
      const filtered = Keys.filter(makePayload(), ['last_name', 'first_name']);
      expect(filtered).toStrictEqual({ first_name: 'John', last_name: 'Doe' });
    });
    it('should keep nested property', () => {
      const filtered = Keys.filter(makePayload(), 'preferences.email.news');
      expect(filtered).toStrictEqual({ preferences: { email: { news: true } } });
    });
    it('should keep nested array property', () => {
      const filtered = Keys.filter(makePayload(), 'posts.[].title');
      expect(filtered).toStrictEqual({ posts: [{ title: 'RBAC' }, { title: 'ABAC' }] });
    });
    it('should keep full array', () => {
      const filtered = Keys.filter(makePayload(), 'posts');
      expect(filtered).toStrictEqual({
        posts: [
          {
            id: 1,
            title: 'RBAC',
            content: 'Lorem ipsum',
            comments: [
              {
                user_id: 3,
                content: 'Super cool',
              },
              {
                user_id: 18,
                content: 'Ugh?',
              },
              {
                user_id: 13,
              },
            ],
            self_comment: 'Do not disclose',
            rating: '**',
          },
          {
            id: 2,
            title: 'ABAC',
            content: 'Lorem ipsum',
            rating: '***',
            tags: ['acl', 'abac'],
          },
        ],
      });
    });
    it('should keep all but negated', () => {
      const filtered = Keys.filter(makePayload(), ['!password', '!posts', '!preferences.email']);
      expect(filtered).toStrictEqual({
        id: 1,
        first_name: 'John',
        last_name: 'Doe',
        password_reset_required: false,
        preferences: {
          sms: { newComment: true },
        },
      });
    });
    it('should not mismatch similar properties', () => {
      expect(Keys.filter(makePayload(), ['password'])).toStrictEqual({ password: 'p@ssw0rd' });
    });
    it('should mismatch similar properties', () => {
      expect(Keys.filter(makePayload(), ['password*'])).toStrictEqual({
        password: 'p@ssw0rd',
        password_reset_required: false,
      });
    });
    it('should keep nothing', () => {
      const filtered = Keys.filter(makePayload(), []);
      expect(filtered).toStrictEqual({});
    });
    it('should keep everything', () => {
      const payload = makePayload();
      const filtered = Keys.filter(payload, '*');
      expect(filtered).toStrictEqual(payload);
    });
    it('should filter an array', () => {
      const data = [
        { foo: 'foo', bar: 'bar' },
        { foo: 'bar', bar: 'foo' },
      ];
      expect(Keys.filter(data, 'foo')).toStrictEqual([{ foo: 'foo' }, { foo: 'bar' }]);
    });
    it('should return an array with empty objects', () => {
      const data = [
        { foo: 'foo', bar: 'bar' },
        { foo: 'bar', bar: 'foo' },
      ];
      expect(Keys.filter(data, [])).toStrictEqual([{}, {}]);
    });
    it('should keep nested properties', () => {
      const filtered = Keys.filter(makePayload(), ['preferences.*']);
      expect(filtered).toStrictEqual({
        preferences: {
          email: { news: true, newPost: false },
          sms: { newComment: true },
        },
      });
    });
    it('should throw if pattern starts with a wild card', () => {
      expect(() => {
        Keys.filter({}, ['*.foo']);
      }).toThrow(/invalid/i);
    });
    it('should throw if pattern starts with unwind', () => {
      expect(() => {
        Keys.filter({}, ['[].foo']);
      }).toThrow(/invalid/i);
    });
    it('should throw if pattern starts with a dot', () => {
      expect(() => {
        Keys.filter({}, ['.foo']);
      }).toThrow(/invalid/i);
    });
    it('should return a new, deep copy of the original object', () => {
      const payload = makePayload();
      const filtered = Keys.filter(payload, '*', false);
      expect(filtered).not.toBe(payload); // 'reference' (not deep) equality
    });
    it('should return the original object itself', () => {
      const payload = makePayload();
      const filtered = Keys.filter(payload, '*', true);
      expect(filtered).toBe(payload); // 'reference' (not deep) equality
    });
  });
});

describe('Keys and prototype keys', () => {
  it('getValues() treats __proto__, constructor and prototype as missing', () => {
    expect(Keys.getValues({}, 'constructor')).toStrictEqual([undefined]);
    expect(Keys.getValues({}, 'constructor.name')).toStrictEqual([undefined]);
    expect(Keys.getValues({}, '__proto__')).toStrictEqual([undefined]);
    expect(Keys.getValues({ a: {} }, 'a.__proto__.toString')).toStrictEqual([undefined]);
    expect(Keys.getValues({ f: () => 1 }, 'f.prototype')).toStrictEqual([undefined]);
  });

  it('filter() removes an own __proto__ key that is not allowed, without touching Object.prototype', () => {
    const data = JSON.parse('{"a": 1, "__proto__": {"polluted": true}}');
    const result = Keys.filter(data, ['a'], true);
    expect(Object.keys(result)).toStrictEqual(['a']);
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')).toBeUndefined();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.prototype).not.toHaveProperty('polluted');
  });

  it('filter() keeps an own __proto__ key that is allowed', () => {
    const data = JSON.parse('{"a": 1, "__proto__": {"b": 2}}');
    const result = Keys.filter(data, ['a', '__proto__.b'], true);
    expect(Object.getOwnPropertyDescriptor(result, '__proto__')?.value).toStrictEqual({ b: 2 });
  });

  it('filter() never deletes from Object.prototype through an inherited path', () => {
    const before = Object.getOwnPropertyNames(Object.prototype).sort();
    Keys.filter({ a: 1 }, ['!__proto__.toString', '!constructor.prototype.hasOwnProperty'], true);
    expect(Object.getOwnPropertyNames(Object.prototype).sort()).toStrictEqual(before);
  });
});

describe('Keys.filter() without patterns', () => {
  it('returns nothing for undefined or null, exactly as for []', () => {
    const data = { a: 1, b: { c: 2 } };
    for (const patterns of [undefined, null]) {
      expect(Keys.filter(data, patterns)).toStrictEqual(Keys.filter(data, []));
      expect(Keys.filter(data, patterns)).toStrictEqual({});
      expect(Keys.filter([data, data], patterns)).toStrictEqual([{}, {}]);
    }
    expect(data).toStrictEqual({ a: 1, b: { c: 2 } });
  });
});
