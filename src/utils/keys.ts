import Lodash from 'lodash';
import { BANG } from '../constants/bang';
import { PROPERTY_SEPARATOR } from '../constants/property-separator';
import { UNWIND } from '../constants/unwind';
import { WILD_CARD } from '../constants/wild-card';
import type { TWildCard } from '../types/wild-card';
import { makeArray } from './make-array';

/** The objects Keys walks: arbitrary JSON-like data, indexed by whatever path segment comes next. */
// biome-ignore lint/suspicious/noExplicitAny: values are read and written back without being inspected
type TRecord = Record<string, any>;

/**
 * Path segments that resolve to an object's prototype machinery rather than to its data. Reading them would hand
 * `Object.prototype` (or a constructor) to a condition, so getValues treats them as missing.
 */
const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// biome-ignore lint/complexity/noStaticOnlyClass: published API (`Keys.filter`, `Keys.list`, …); making it a module of functions would break every consumer
export abstract class Keys {
  private static remove(obj: TRecord, pattern: string) {
    if (!pattern) {
      return obj;
    }

    const parts = pattern.split(PROPERTY_SEPARATOR);
    const count = parts.length;
    const leadingPart = parts[0];
    const nextPart = parts[1];
    const isNextPartUnwind = Keys.isUnwind(nextPart);
    const isLast = isNextPartUnwind ? count === 2 : count === 1;

    // Only ever touch the object's own data. The paths come from Keys.list(), which lists own properties, so this
    // changes nothing for them — but it stops a path through an inherited `__proto__` from reaching Object.prototype.
    // biome-ignore lint/suspicious/noPrototypeBuiltins: Object.hasOwn is ES2022; the lib and the support policy stop at ES2017
    if (!Object.prototype.hasOwnProperty.call(obj, leadingPart)) {
      return obj;
    }

    if (isLast) {
      delete obj[leadingPart];
      return obj;
    }

    if (isNextPartUnwind) {
      if (Array.isArray(obj[leadingPart])) {
        let emptied = 0;
        obj[leadingPart].forEach((element: TRecord) => {
          Keys.remove(element, parts.slice(2).join(PROPERTY_SEPARATOR));
          if (Lodash.isEmpty(element)) {
            emptied++;
          }
        });
        if (emptied === obj[leadingPart].length) {
          delete obj[leadingPart];
        }
      } else {
        delete obj[leadingPart];
      }

      return obj;
    }

    if (Lodash.isPlainObject(obj[leadingPart])) {
      Keys.remove(obj[leadingPart], parts.slice(1).join(PROPERTY_SEPARATOR));
      if (Lodash.isEmpty(obj[leadingPart])) {
        delete obj[leadingPart];
      }
      return obj;
    } else {
      delete obj[leadingPart];
    }

    return obj;
  }

  private static isInvalidPattern(pattern: string) {
    Keys.unNegate(pattern);

    if (Keys.isWildCard(pattern)) {
      return false;
    }

    return pattern.startsWith(WILD_CARD) || pattern.startsWith(UNWIND) || pattern.startsWith(PROPERTY_SEPARATOR);
  }

  private static isNegated(pattern: string) {
    return pattern.charAt(0) === BANG;
  }

  private static unNegate(pattern: string) {
    if (Keys.isNegated(pattern)) {
      return pattern.slice(1);
    }
    return pattern;
  }

  private static isUnwind(pattern: string) {
    return pattern === UNWIND;
  }

  private static isWildCard(patterns: string | string[]) {
    return patterns === WILD_CARD || (Array.isArray(patterns) && patterns.length === 1 && patterns[0] === WILD_CARD);
  }

  private static escapeForRegExp(str: string): string {
    return str.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&').replace(/\\\*$/, '.*'); // Trailing wild card accepts anything
  }

  private static toPath(parts: string[], prefix = '') {
    return Keys.prefix(parts.join(PROPERTY_SEPARATOR), prefix);
  }

  private static prefix(path: string, prefix: string) {
    return prefix ? prefix + PROPERTY_SEPARATOR + path : path;
  }
  // biome-ignore lint/suspicious/noExplicitAny: published default; callers read the values without narrowing
  public static getValues<T = any>(data: unknown, path: string): T[] {
    if (Array.isArray(data)) {
      return Lodash.flattenDeep(data.map((element) => Keys.getValues<T>(element, path))) as T[];
    }

    const parts = path.split(PROPERTY_SEPARATOR);
    const leadingPart = parts[0];
    const nextPart = parts[1];
    const isNextUnwind = Keys.isUnwind(nextPart);
    const isLast = isNextUnwind ? parts.length === 2 : parts.length === 1;

    if (Lodash.isNil(data) || PROTOTYPE_KEYS.has(leadingPart)) {
      return [undefined] as T[];
    }

    const record = data as TRecord;

    if (isLast) {
      return Lodash.flattenDeep([record[leadingPart]]) as T[];
    }

    if (isNextUnwind) {
      if (Array.isArray(record[leadingPart])) {
        return Lodash.flattenDeep(
          record[leadingPart].map((element: unknown) => {
            return Keys.getValues<T>(element, parts.slice(2).join(PROPERTY_SEPARATOR));
          }),
        ) as T[];
      } else {
        return [undefined] as T[];
      }
    } else {
      return Keys.getValues<T>(record[leadingPart], parts.slice(1).join(PROPERTY_SEPARATOR));
    }
  }

  public static filter<T extends {}>(data: T, matchingPatterns: TWildCard | [TWildCard], allowMutateData?: boolean): T;
  public static filter<T extends {}>(
    data: T[],
    matchingPatterns: TWildCard | [TWildCard],
    allowMutateData?: boolean,
  ): T[];
  public static filter<T extends {}>(
    data: T[],
    matchingPatterns: string | string[] | null | undefined,
    allowMutateData?: boolean,
  ): Partial<T>[];
  public static filter<T extends {}>(
    data: T,
    matchingPatterns: string | string[] | null | undefined,
    allowMutateData?: boolean,
  ): Partial<T>;
  // biome-ignore lint/complexity/noBannedTypes: published constraint; `{}` admits primitives, which filter returns unchanged
  public static filter<T extends {} | {}[]>(
    data: T | T[],
    matchingPatterns: string | string[] | null | undefined,
    allowMutateData = false,
  ): Partial<T> | Partial<T>[] {
    // No patterns means nothing is returned, exactly like []. It is what an access hands over when its decisive
    // permission declares no returnedAttributes, or when there is no decisive permission at all — so it must fail
    // closed. Pass '*' explicitly for "everything".
    if (matchingPatterns === undefined || matchingPatterns === null) {
      matchingPatterns = [];
    }

    if (Keys.isWildCard(matchingPatterns)) {
      return allowMutateData ? data : Lodash.cloneDeep(data);
    }

    if (Array.isArray(data)) {
      return data.map((element) => Keys.filter(element, matchingPatterns)) as T;
    }

    matchingPatterns = makeArray(matchingPatterns);

    if (!matchingPatterns.length) {
      return {};
    }

    const patterns: string[] = [];
    let someNegated = false;
    let isBlackList = true;

    const registerPattern = (pattern: string) => {
      if (Keys.isInvalidPattern(pattern)) {
        throw new Error(`Invalid pattern: "${pattern}".`);
      }
      patterns.push(pattern);
    };

    for (const pattern of matchingPatterns) {
      if (Keys.isNegated(pattern)) {
        someNegated = true;
        registerPattern(Keys.unNegate(pattern));
      } else {
        isBlackList = false;
        registerPattern(pattern);
      }

      if (someNegated && !isBlackList) {
        throw new Error(`Cannot use both black and white list modes at the same time.`);
      }
    }

    if (!Lodash.isPlainObject(data)) {
      return data;
    }

    const result = allowMutateData ? data : Lodash.cloneDeep(data);
    const objKeys = Keys.list(data);

    for (const key of objKeys) {
      let shouldRemove = true;

      for (const pattern of patterns) {
        if (Keys.implies(pattern, key)) {
          shouldRemove = isBlackList;
          break;
        } else if (isBlackList) {
          shouldRemove = false;
        }
      }

      if (shouldRemove) {
        Keys.remove(result as TRecord, key);
      }
    }

    return result;
  }

  // biome-ignore lint/complexity/noBannedTypes: published signature; any non-nullish value can be listed
  public static list(obj: {}, prefix = ''): string[] {
    const result: string[] = [];
    const record = obj as TRecord;

    for (const key of Object.getOwnPropertyNames(obj)) {
      const objValue = record[key];

      if (Array.isArray(objValue)) {
        if (Lodash.isPlainObject(record[key][0])) {
          const allKeys: Set<string> = record[key].reduce((set: Set<string>, element: object) => {
            const elementKeys = Keys.list(element);
            for (const elementKey of elementKeys) {
              set.add(elementKey);
            }
            return set;
          }, new Set());
          for (const subKey of Array.from(allKeys)) {
            result.push(Keys.toPath([key, UNWIND, subKey], prefix));
          }
        } else {
          result.push(Keys.toPath([key, UNWIND], prefix));
        }

        continue;
      }

      if (Lodash.isPlainObject(objValue)) {
        result.push(...Keys.list(record[key], Keys.toPath([key], prefix)));
        continue;
      }

      result.push(Keys.toPath([key], prefix));
    }
    return result;
  }

  public static implies(pattern: string, key: string) {
    const reg = new RegExp(`^${Keys.escapeForRegExp(pattern)}${pattern.endsWith(WILD_CARD) ? '' : '(\\..+)?$'}`);
    return Keys.isWildCard(pattern) || !!reg.exec(key);
  }
}
