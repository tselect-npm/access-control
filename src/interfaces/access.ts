import type { DecisionCode } from '../constants/decision-code';
import type { TAccessJournal, TAccessJournalEntry } from '../types/access-journal';
import type { TAccessJSON } from '../types/access-json';
import type { TAction } from '../types/action';
import type { TAttributeName } from '../types/attribute-name';
import type { TEnvironment } from '../types/environment';
import type { TPermission } from '../types/permission';
import type { TResource } from '../types/resource';
import type { TWildCard } from '../types/wild-card';

export interface IAccess {
  isAllowed(): boolean;
  isDenied(): boolean;
  allow(decisivePermission: TPermission): this;
  deny(code: DecisionCode, decisivePermission?: TPermission): this;
  getEnvironment(): TEnvironment | null | undefined;
  getResource(): TResource;
  getAction(): TAction;
  getDecisivePermission(): TPermission | null;
  getReturnedAttributes(): TAttributeName[] | TWildCard | undefined;
  // biome-ignore lint/complexity/noBannedTypes: published return type; see Access#getCustomData
  getCustomData(): Object | undefined;
  getDecisionCode(): DecisionCode;
  isEvaluated(): boolean;
  getConsideredPermissions(): TPermission[];
  getJournal(): TAccessJournal;
  logJournalEntry(entry: TAccessJournalEntry): this;
  toJSON(): TAccessJSON;
}
