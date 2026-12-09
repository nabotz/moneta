import { MAX_IMAGE_BYTES, ScanRequest, ScanResponse, type AssetQuote } from '@moneta/shared';
import { loadCatalog } from '../catalog';
import { aliasesJson, themesJson } from '../data.generated';
import { ProxyServices } from '../deps';
import type { Env } from '../env';
import { HttpError, errorBody } from '../errors';
import { meta } from '../http';
import { MAX_BODY_BYTES } from '../limits';
import { DeadlineExceeded, SCAN_TIMEOUT_MS, beforeDeadline } from './deadline';
import { createMatcher } from './matcher';
import { VisionError, analyzePhoto } from './vision';

export interface ScanContext {
  services?: ProxyServices;
  maxBodyBytes?: number;
  analyze?: typeof analyzePhoto;
  deadline?: number;
}

const QUOTE_TIMEOUT_MS = 700;
const MIN_QUOTE_WINDOW_MS = 200;
const RESPONSE_RESERVE_MS = 100;
const noStore = { 'cache-control': 'no-store' };
let matcher: ReturnType<typeof createMatcher> | undefined;

export async function handleScan(request: Request, env: Env, context: ScanContext = {}): Promise<Response> {
  const deadline = context.deadline ?? Date.now() + SCAN_TIMEOUT_MS;
  try {
    return await beforeDeadline(deadline, (signal) => scan(request, env, context, deadline, signal));
  } catch (error) {
    return scanErrorResponse(error, env);
  }
}

async function scan(request: Request, env: Env, context: ScanContext, deadline: number, signal: AbortSignal) {
  const body = await readRequest(request, context.maxBodyBytes ?? MAX_BODY_BYTES, signal);
  signal.throwIfAborted();
  const parsed = ScanRequest.safeParse(body);
  if (!parsed.success) throw new HttpError(400, 'bad_request', 'Send a JPEG photo in the scan request.');

  const { imageBase64, currency } = parsed.data;
  validateImage(imageBase64);
  const result = await (context.analyze ?? analyzePhoto)(imageBase64, env, {
    deadline,
  });
  signal.throwIfAborted();
  matcher ??= createMatcher(loadCatalog(), aliasesJson, themesJson);
  const matches = matcher.matchCompanies(result.companies);
  const fallback = matches.length === 0 ? matcher.fallbackFor(result.seen) : undefined;
  const services = context.services ?? (env.COINGECKO_API_KEY ? new ProxyServices(env) : undefined);
  const quoteDeadline = Math.min(Date.now() + QUOTE_TIMEOUT_MS, deadline - RESPONSE_RESERVE_MS);
  let quotes = new Map<string, AssetQuote | null>();
  if (matches.length && services && quoteDeadline - Date.now() >= MIN_QUOTE_WINDOW_MS) {
    try {
      quotes = await beforeDeadline(quoteDeadline, () =>
        services.quotes.quotesFor(
          matches.map(({ entry }) => entry),
          currency,
        ),
      );
    } catch {
      // QuoteService can continue its cache work. The scan returns its matches with null quotes.
    }
  }

  const output = ScanResponse.parse({
    data: {
      scanId: crypto.randomUUID(),
      seen: result.seen,
      companies: matches.map(({ entry, company }) => ({
        assetId: entry.id,
        name: entry.name,
        symbol: entry.symbol,
        relation: company.relation,
        why: company.why,
        confidence: company.confidence,
        quote: quotes.get(entry.id) ?? null,
      })),
      ...(fallback ? { fallback } : {}),
    },
    meta: meta(quotes.size > 0 && services?.stale.isStale),
  });
  return Response.json(output, { headers: noStore });
}

export function scanErrorResponse(error: unknown, env?: Env): Response {
  if (error instanceof DeadlineExceeded) {
    return Response.json(errorBody('vision_failed', 'The photo scan timed out. Please try again.', true), {
      status: 504,
      headers: noStore,
    });
  }
  if (error instanceof VisionError) {
    if (env?.ENVIRONMENT === 'production') {
      console.warn('vision_scan_failure', {
        provider: error.provider,
        kind: error.kind,
        upstreamStatus: error.upstreamStatus ?? null,
      });
    }
    const timedOut = error.kind === 'timeout';
    const unconfigured = error.kind === 'config' || error.kind === 'fallback_unavailable';
    const status = timedOut ? 504 : unconfigured ? 503 : 502;
    const message = timedOut
      ? 'The photo scan timed out. Please try again.'
      : 'The photo scan is temporarily unavailable. Please try again later.';
    const retryable =
      error.kind !== 'config' && error.kind !== 'redirect' && ![400, 401, 403, 404].includes(error.upstreamStatus ?? 0);
    return Response.json(errorBody('vision_failed', message, retryable), {
      status,
      headers: noStore,
    });
  }
  if (error instanceof HttpError) {
    return Response.json(errorBody(error.code, error.message, error.retryable), {
      status: error.status,
      headers: noStore,
    });
  }
  return Response.json(errorBody('internal', 'Something went wrong on our side.', true), {
    status: 500,
    headers: noStore,
  });
}

async function readRequest(request: Request, limit: number, signal: AbortSignal): Promise<unknown> {
  const tooLarge = () =>
    new HttpError(413, 'image_too_large', 'That request body is too large. Please retake the photo.');
  if (Number(request.headers.get('content-length')) > limit) throw tooLarge();

  const reader = request.body?.getReader();
  const cancel = () => {
    void reader?.cancel().catch(() => undefined);
  };
  signal.addEventListener('abort', cancel, { once: true });
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  try {
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > limit) {
          cancel();
          throw tooLarge();
        }
        body += decoder.decode(value, { stream: true });
      }
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'bad_request', 'The request body must be JSON.');
  } finally {
    signal.removeEventListener('abort', cancel);
    reader?.releaseLock();
  }
}

function validateImage(base64: string) {
  const padding = base64.endsWith('==') ? 2 : Number(base64.endsWith('='));
  const unpaddedLength = base64.length - padding;
  if (Math.floor((unpaddedLength * 3) / 4) > MAX_IMAGE_BYTES) {
    throw new HttpError(413, 'image_too_large', 'The JPEG is larger than 1 MB. Please retake the photo.');
  }
  // The first four base64 characters encode the JPEG FF D8 FF signature.
  if (
    !base64.startsWith('/9j/') ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) ||
    /\s/.test(base64) ||
    unpaddedLength % 4 === 1 ||
    (padding !== 0 && base64.length % 4 !== 0)
  ) {
    throw new HttpError(400, 'bad_request', 'Send the JPEG photo as base64.');
  }
}
