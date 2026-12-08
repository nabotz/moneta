/**
 * Response plumbing: the `{ data, meta }` envelope, contract validation and error mapping.
 *
 * Rule we hold ourselves to: a body leaves this Worker only if it passed its zod schema from
 * `@moneta/shared`. If validation ever fails that is a proxy bug, so we answer `internal` with a
 * short message, log the zod issues, and never leak internals to the phone.
 */
import {
  ApiError as ApiErrorSchema,
  ATTRIBUTION,
  CONTRACT_VERSION,
  Meta,
  type ApiError,
} from '@moneta/shared';
import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { z } from 'zod';
import { ConfigError, HttpError, UpstreamError } from './errors';

export interface EnvelopeOptions {
  /** True when at least one part of the body came from cache after an upstream error. */
  stale?: boolean;
}

export function meta(stale = false): z.infer<typeof Meta> {
  return stale ? { attribution: ATTRIBUTION, contractVersion: CONTRACT_VERSION, stale: true } : { attribution: ATTRIBUTION, contractVersion: CONTRACT_VERSION };
}

/**
 * Validate `body` against its contract schema and send it.
 *
 * The schema is the last line of defence: if a mapping bug ever produces a `NaN` price or a missing
 * field, the phone gets a clean `internal` error instead of a body that crashes the app's parser.
 */
export function sendContract<T>(c: Context, schema: z.ZodType<T>, body: T, status: ContentfulStatusCode = 200): Response {
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    console.error('contract violation while responding', JSON.stringify(parsed.error.issues));
    return errorResponse(c, 500, 'internal', 'The proxy produced a response that does not match the contract.', false);
  }
  return c.json(parsed.data, status);
}

export function errorResponse(
  _c: Context,
  status: number,
  code: ApiError['error']['code'],
  message: string,
  retryable: boolean,
  headers?: Record<string, string>,
): Response {
  const body: ApiError = { error: { code, message, retryable } };
  // Our own error bodies are built from schema-valid pieces; assert once so a typo cannot ship.
  ApiErrorSchema.parse(body);
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

/** One place that decides status + contract code for every thrown error. */
export function handleError(c: Context, error: unknown): Response {
  if (error instanceof HttpError) {
    return errorResponse(c, error.status, error.code, error.message, error.retryable);
  }
  if (error instanceof UpstreamError) {
    console.warn('upstream error', error.message, error.status ?? '');
    return errorResponse(
      c,
      502,
      'upstream_error',
      'Our market-data provider is not answering right now. Please try again in a moment.',
      true,
    );
  }
  if (error instanceof ConfigError) {
    console.error('config error', error.message);
    return errorResponse(c, 500, 'internal', 'The proxy is not configured yet.', false);
  }
  console.error('unhandled error', error instanceof Error ? error.stack ?? error.message : error);
  return errorResponse(c, 500, 'internal', 'Something went wrong on our side.', true);
}