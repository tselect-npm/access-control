import type { ConditionEvaluationErrorCode } from '../constants/condition-evaluation-error-code';
import type { ConditionEvaluationResultCode } from '../constants/condition-evaluation-result-code';
import type { TConditionEvaluationErrorDetails } from './condition-evaluation-error-details';

export type TConditionEvaluationJSON = {
  succeeded: boolean;
  resultCode: ConditionEvaluationResultCode;
  errorCode: ConditionEvaluationErrorCode | null;
  errorDetails: TConditionEvaluationErrorDetails | null;
};
