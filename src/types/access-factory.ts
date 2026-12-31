import type { IAccess } from '../interfaces/access';
import type { TAccessConstructorOptions } from './access-constructor-options';

export type TAccessFactory = (options: TAccessConstructorOptions) => IAccess;
