import { httpsCallable } from 'firebase/functions';

import { functions } from '../firebase/firebase';
import {
  ERROR_REASONS,
  type ApiName,
  type ApiRequest,
  type ApiResponse,
  type ErrorDetails,
  type ErrorReason,
} from '../shared';

/**
 * The only way the app calls the backend.
 *
 * A call that gets no answer in time is repeated. That is safe because the request, including
 * its requestId, is the same each time and the backend does the work once. If every attempt
 * fails the caller still holds the request and can offer "Try again" with the same id.
 */

const ATTEMPT_TIMEOUT_MS = 15_000;
const RETRY_DELAYS_MS = [800, 2_500];
const RETRYABLE_CODES = ['unavailable', 'deadline-exceeded', 'internal', 'cancelled', 'unknown'];

export type ApiFailure = ErrorReason | 'offline' | 'unexpected';

export class ApiError extends Error {
  constructor(
    readonly reason: ApiFailure,
    readonly field: string | null = null,
    readonly retryAfterSeconds: number | null = null
  ) {
    super(reason);
    this.name = 'ApiError';
  }
}

const ID_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/** Create once per action the person takes, keep it with the draft, and send it on every retry. */
export function createRequestId(): string {
  let id = '';
  for (let index = 0; index < 24; index += 1) {
    id += ID_CHARACTERS[Math.floor(Math.random() * ID_CHARACTERS.length)];
  }
  return id;
}

type CallableError = { code?: unknown; details?: Partial<ErrorDetails> | null };

function toApiError(error: unknown): { error: ApiError; retry: boolean } {
  if (error instanceof ApiError) {
    return { error, retry: error.reason === 'offline' };
  }

  const { code, details } = (typeof error === 'object' && error !== null ? error : {}) as CallableError;
  const reason = ERROR_REASONS.find((known) => known === details?.reason);
  if (reason) {
    return { error: new ApiError(reason, details?.field ?? null, details?.retryAfterSeconds ?? null), retry: false };
  }

  const shortCode = typeof code === 'string' ? code.replace(/^functions\//, '') : 'unknown';
  if (shortCode === 'unauthenticated') {
    return { error: new ApiError('sign_in_required'), retry: false };
  }
  // The SDK reports a lost connection as "internal", the same as a crash on the server.
  const retry = RETRYABLE_CODES.includes(shortCode);
  return { error: new ApiError(retry ? 'offline' : 'unexpected'), retry };
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

/** For what may be lost but must not be done twice. Everything else goes through `callApi`. */
export async function callApiOnce<N extends ApiName>(name: N, request: ApiRequest<N>): Promise<ApiResponse<N>> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ApiError('offline')), ATTEMPT_TIMEOUT_MS);
  });

  try {
    const call = httpsCallable<ApiRequest<N>, ApiResponse<N>>(functions, name);
    const result = await Promise.race([call(request), timeout]);
    return result.data;
  } finally {
    clearTimeout(timer);
  }
}

export async function callApi<N extends ApiName>(
  name: N,
  request: ApiRequest<N>
): Promise<ApiResponse<N>> {
  for (let index = 0; ; index += 1) {
    try {
      return await callApiOnce(name, request);
    } catch (caught) {
      const { error, retry } = toApiError(caught);
      if (!retry || index >= RETRY_DELAYS_MS.length) {
        throw error;
      }
      await wait(RETRY_DELAYS_MS[index]);
    }
  }
}
