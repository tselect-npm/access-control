import type { TPermission } from '../types/permission';
import type { ISubject } from './subject';

export interface IStore {
  getPermissionsForSubject(subject: ISubject<object>): TPermission[] | Promise<TPermission[]>;
}
