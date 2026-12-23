import { fill, FAILURE_COPY } from '../i18n/copy';
import { ApiError } from '../repositories/apiClient';
import type { AppLanguage } from '../types/profile';

/** One sentence a person can act on, in their language, for any error the app can meet. */
export function getFailureMessage(error: unknown, language: AppLanguage): string {
  if (error instanceof ApiError) {
    return fill(FAILURE_COPY[error.reason][language], language, {
      minutes: Math.max(1, Math.ceil((error.retryAfterSeconds ?? 60) / 60)),
    });
  }
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
  const reason = code.includes('permission-denied')
    ? 'not_allowed'
    : code.includes('unavailable') || code.includes('network')
      ? 'offline'
      : 'unexpected';
  return fill(FAILURE_COPY[reason][language], language);
}
