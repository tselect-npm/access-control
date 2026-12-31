import type { IAccess } from '../interfaces/access';
import type { IAccessAuthorizer } from '../interfaces/access-authorizer';
import type { IAccessControl } from '../interfaces/access-control';
import type { IStore } from '../interfaces/store';
import type { ISubject } from '../interfaces/subject';
import type { TAccessControlManagerConstructorOptions } from '../types/access-control-manager-constructor-options';
import type { TAction } from '../types/action';
import type { TEnvironment } from '../types/environment';
import type { TResource } from '../types/resource';
import { AccessAuthorizer } from './access-authorizer';

export class AccessControl implements IAccessControl {
  private store: IStore;
  private authorizer: IAccessAuthorizer;

  public constructor(options: TAccessControlManagerConstructorOptions) {
    this.store = options.store;
    this.authorizer = options.authorizer || new AccessAuthorizer(options.authorizerOptions);
  }

  public async authorize(
    subject: ISubject<object>,
    resource: TResource,
    action: TAction,
    environment?: TEnvironment,
  ): Promise<IAccess> {
    const permissions = await this.store.getPermissionsForSubject(subject);
    return await this.authorizer.authorize(resource, action, permissions, environment);
  }

  public async can(
    subject: ISubject<object>,
    resource: TResource,
    action: TAction,
    environment?: TEnvironment,
  ): Promise<boolean> {
    const access = await this.authorize(subject, resource, action, environment);
    return access.isAllowed();
  }
}
