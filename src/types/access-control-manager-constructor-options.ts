import type { IAccessAuthorizer } from '../interfaces/access-authorizer';
import type { IStore } from '../interfaces/store';
import type { TAuthorizerConstructorOptions } from './authorizer-constructor-options';

export type TAccessControlManagerConstructorOptions = {
  store: IStore;
  authorizer?: IAccessAuthorizer;
  authorizerOptions?: TAuthorizerConstructorOptions;
};
