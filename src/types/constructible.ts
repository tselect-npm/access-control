/** Any class whose instances are `T`. Vendored from `@bluejay/utils@4.0.0`. */
// biome-ignore lint/suspicious/noExplicitAny: a constructor's arguments are whatever the class declares
export type TConstructible<T> = new (...args: any[]) => T;
