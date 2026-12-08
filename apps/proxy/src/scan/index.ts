/**
 * `POST /scan` — STUB. Owned by T3, which replaces this file's body with the vision → matcher →
 * quotes pipeline. The exported signature is the contract between T2 and T3:
 *
 *     handleScan(request, env, context?) -> Promise<Response>
 *
 * T3's spec documents `handleScan(request, env)`; the optional third argument is additive and lets
 * the router hand over the per-request services (Coingecko client, quote service) so T3 does not have
 * to build them again. Everything T2 owes T3 is already here:
 *   1. request validation against `ScanRequest`,
 *   2. body-size enforcement (`image_too_large`) before any paid vision call,
 *   3. the `ApiError` shape for failures.
 *
 * Not implemented yet (T3): vision call, catalog matcher, quotes, fallback themes, scanId.
 */
import { ScanRequest, type ApiError } from '@moneta/shared';
import type { Env } from '../env';
import type { ProxyServices } from '../deps';
import { errorBody } from '../errors';
import { MAX_BODY_BYTES } from '../limits';

export interface ScanContext {
  /** Per-request services (quotes, Coingecko client, cache). Optional so `handleScan(request, env)` works. */
  services?: ProxyServices;
  /** Override for tests; defaults to the spec's 1.5 MB body cap. */
  maxBodyBytes?: number;
}

export async function handleScan(request: Request, _env: Env, context: ScanContext = {}): Promise<Response> {
  const maxBytes = context.maxBodyBytes ?? MAX_BODY_BYTES;

  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return errorResponse(413, 'image_too_large', tooLargeMessage(maxBytes), false);
  }

  let body: unknown;
  try {
    const text = await request.text();
    // `content-length` can lie or be absent; measure what we actually received.
    if (new TextEncoder().encode(text).length > maxBytes) {
      return errorResponse(413, 'image_too_large', tooLargeMessage(maxBytes), false);
    }
    body = JSON.parse(text);
  } catch {
    return errorResponse(400, 'bad_request', 'The request body must be JSON.', false);
  }

  const parsed = ScanRequest.safeParse(body);
  if (!parsed.success) {
    return errorResponse(400, 'bad_request', 'The request body does not match ScanRequest v1.', false);
  }

  // TODO(T3): vision → matcher → quotes. Keep the signature; replace this return.
  return errorResponse(501, 'internal', 'scan not implemented', false);
}

/** 1.5 MB is a ceiling, not the product limit: the contract caps the decoded JPEG at 1 MB. */
function tooLargeMessage(maxBytes: number): string {
  const mb = (maxBytes / 1_000_000).toFixed(1).replace(/\.0$/, '');
  return `That request body is larger than ${mb} MB. Please retake the photo.`;
}

function errorResponse(status: number, code: ApiError['error']['code'], message: string, retryable: boolean): Response {
  return new Response(JSON.stringify(errorBody(code, message, retryable)), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}