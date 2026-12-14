/**
 * Hono app for the Moneta data API (contract v1) and public Android association metadata.
 *
 * Middleware order matters:
 *   1. CORS (the app is native; `wrangler dev` + browser tools need it)
 *   2. Android asset links served without upstream services or quotas, then scan deadline
 *   3. services (one `ProxyServices` bundle per request — holds cache, limiter, stale tracker)
 *   4. body cap (1.5 MB, spec step 6) — refuse oversized input before reading it
 *   5. rate limit (cheapest rejection before any paid upstream call)
 *   6. routes and error handling validate responses against `@moneta/shared`
 */
import { CONTRACT_VERSION, HealthResponse, INSTALL_ID_HEADER } from '@moneta/shared';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import type { Env, Variables } from './env';
import { ProxyServices, type ServiceOptions } from './deps';
import { errorResponse, handleError, sendContract } from './http';
import { MAX_BODY_BYTES, subjectFromHeaders } from './limits';
import { VERSION } from './version';
import { assetRoute } from './routes/asset';
import { catalogRoute } from './routes/catalog';
import { etfRoute } from './routes/etf';
import { logoRoute } from './routes/logo';
import { createPulseRoute } from './routes/pulse';
import { recapRoute } from './routes/recap';
import { skrPriceRoute } from './routes/skr-price';
import { walletRoute } from './routes/wallet';
import { handleScan, scanErrorResponse } from './scan';
import { DeadlineExceeded, SCAN_TIMEOUT_MS, beforeDeadline } from './scan/deadline';

const ANDROID_CERT_SHA256 = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/;

function isRateLimitExcludedPath(path: string): boolean {
  return path === '/health' || path === '/.well-known/assetlinks.json' || path.startsWith('/logos/');
}

export interface AppOptions extends ServiceOptions {
  /** Disable for unit tests that should not exercise limits. */
  rateLimit?: boolean;
  /**
   * Fallback bindings for runtimes that call `app.fetch(request)` with no env (unit tests, a plain
   * Node `Request`). In a Worker, `c.env` always wins.
   */
  env?: Env;
}

export function createApp(options: AppOptions = {}) {
  const app = new Hono<{ Bindings: Env; Variables: Variables }>();
  const pulseRoute = createPulseRoute();

  app.use('*', cors({ origin: '*', allowHeaders: ['content-type', INSTALL_ID_HEADER], maxAge: 86400 }));
  app.get('/logos/:imageId/:size/:file', (c) => logoRoute(c, options.fetchImpl ?? fetch));

  app.get('/.well-known/assetlinks.json', (c) => {
    const fingerprint = (c.env?.ANDROID_RELEASE_CERT_SHA256 ?? options.env?.ANDROID_RELEASE_CERT_SHA256)?.trim();
    if (!fingerprint || !ANDROID_CERT_SHA256.test(fingerprint)) {
      return errorResponse(c, 503, 'internal', 'Android release identity is unavailable.', false, {
        'cache-control': 'no-store',
      });
    }
    return c.json(
      [
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: 'app.moneta.own',
            sha256_cert_fingerprints: [fingerprint],
          },
        },
      ],
      200,
      { 'cache-control': 'public, max-age=300' },
    );
  });

  app.use('/scan', async (c, next) => {
    if (c.req.method !== 'POST') return next();
    c.header('cache-control', 'no-store');
    const deadline = Date.now() + SCAN_TIMEOUT_MS;
    c.set('scanDeadline', deadline);
    try {
      await beforeDeadline(deadline, () => next());
    } catch (error) {
      if (!(error instanceof DeadlineExceeded)) throw error;
      // next() may have finalized c.res just as the deadline expired.
      c.res = scanErrorResponse(error);
    }
  });

  // One service bundle per request. Installed before anything else can fail so the error handler and
  // the rate limiter always have what they need.
  app.use('*', async (c, next) => {
    // In a Worker `c.env` carries the real bindings; in tests it is `{}` and `options.env` supplies
    // them. Merging keeps both honest (and lets a test override one binding without losing the rest).
    const env: Env = { ...(options.env ?? {}), ...((c.env ?? {}) as Env) };
    c.set('services', new ProxyServices(env, options));
    await next();
  });

  app.get('/pulse', (c) => pulseRoute(c, c.var.services));

  app.use('*', async (c, next) => {
    const declared = Number(c.req.header('content-length') ?? '0');
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      return errorResponse(c, 413, 'image_too_large', 'That request body is too large.', false);
    }
    await next();
  });

  app.use('*', async (c, next) => {
    if (options.rateLimit === false || isRateLimitExcludedPath(c.req.path)) return next();
    const { limiter, envForScan: env } = c.var.services;
    if (env.ENVIRONMENT === 'production' && !env.RATE_LIMIT) {
      return errorResponse(c, 503, 'internal', 'The proxy rate limiter is unavailable. Please try again later.', true);
    }
    const bucket = c.req.method === 'POST' && c.req.path === '/scan' ? 'scan' : 'standard';
    const scheduleWrite = (promise: Promise<void>) => {
      try {
        c.executionCtx.waitUntil(promise);
      } catch {
        // Hono's test adapter has no execution context; the promise is already self-contained.
        void promise;
      }
    };
    const decision = await limiter.check(
      bucket,
      subjectFromHeaders(c.req.raw.headers, INSTALL_ID_HEADER),
      scheduleWrite,
    );
    if (!decision.allowed) {
      return errorResponse(
        c,
        429,
        'rate_limited',
        bucket === 'scan'
          ? 'You have used today’s scans. Come back tomorrow or keep exploring assets.'
          : 'Too many requests from this device. Please try again in a moment.',
        true,
        { 'retry-after': String(Math.max(decision.resetSeconds, 1)) },
      );
    }
    // Best effort only: a non-finite count would be a nonsense header, so omit it instead.
    if (Number.isFinite(decision.remaining)) c.header('x-ratelimit-remaining', String(decision.remaining));
    await next();
  });

  app.get('/health', (c) =>
    sendContract(c, HealthResponse, { ok: true, version: VERSION, contractVersion: CONTRACT_VERSION }),
  );

  app.get('/catalog', (c) => catalogRoute(c, c.var.services));
  app.get('/prices/skr', (c) => skrPriceRoute(c, c.var.services));
  app.get('/assets/:id', (c) => assetRoute(c, c.var.services));
  app.get('/etf/:id', (c) => etfRoute(c, c.var.services));
  app.get('/wallet/:address', (c) => walletRoute(c, c.var.services));
  app.get('/recap/:address', (c) => recapRoute(c, c.var.services));

  app.post('/scan', (c) =>
    handleScan(c.req.raw, c.var.services.envForScan, {
      services: c.var.services,
      deadline: c.var.scanDeadline,
      waitUntil: (promise) => c.executionCtx.waitUntil(promise),
    }),
  );

  app.notFound((c) => errorResponse(c, 404, 'not_found', `No route for ${c.req.method} ${c.req.path}.`, false));

  app.onError((error, c) => (c.var.scanDeadline ? scanErrorResponse(error, c.env) : handleError(c, error)));

  return app;
}
