import type { DecisionCode } from '../constants/decision-code';
import type { TAccessJournal } from './access-journal';
import type { TAction } from './action';
import type { TEnvironment } from './environment';
import type { TPermission } from './permission';
import type { TResource } from './resource';

export type TAccessJSON = {
  allowed: boolean;
  resource: TResource;
  action: TAction;
  decisionCode: DecisionCode;
  consideredPermissions: TPermission[];
  environment: TEnvironment | null;
  decisivePermission: TPermission | null;
  journal: TAccessJournal;
};
