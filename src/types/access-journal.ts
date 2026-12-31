import type { TConditionEvaluationJSON } from './condition-evaluation-json';
import type { TPermissionId } from './permission-id';

export type TAccessJournalEntry = {
  permissionId: TPermissionId;
  conditionEvaluation: TConditionEvaluationJSON;
};
export type TAccessJournal = TAccessJournalEntry[];
