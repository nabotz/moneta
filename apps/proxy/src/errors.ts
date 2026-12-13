import type { ApiError } from '@moneta/shared';

export type ApiErrorCode = ApiError['error']['code'];

/** An error we chose the status code, contract code and message for. Safe to show the user. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/** Coingecko (or any upstream) failed. `status` is the upstream HTTP status when there was one. */
export class UpstreamError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'UpstreamError';
  }
}

/** The worker is missing configuration (a secret or binding). Never contains the secret itself. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

/**
 * Upstream 4xx answers are a property of the request (unknown id, bad param), not a transient
 * failure, so they must not be masked with stale cache data. 429 is the exception: it is
 * transient and stale data is exactly what we want to serve.
 */
export function isPermanentUpstreamError(error: unknown): boolean {
  if (!(error instanceof UpstreamError) || error.status === undefined) return false;
  return error.status >= 400 && error.status < 500 && error.status !== 429;
}

export function isUpstreamAuthError(error: unknown): boolean {
  return error instanceof UpstreamError && (error.status === 401 || error.status === 403);
}

export function errorBody(code: ApiErrorCode, message: string, retryable: boolean): ApiError {
  return { error: { code, message, retryable } };
}
