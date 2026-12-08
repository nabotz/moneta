/**
 * Hono app — every public route of the Moneta proxy (contract v1).
 *
 * Middleware order matters:
 *   1. CORS (the app is native; `wrangler dev` + browser tools need it)
 *   2. services (one `ProxyServices` bundle per request — holds cache, limiter, stale tracker)
 *   3. body cap (1.5 MB, spec step 6) — refuse oversized input before reading it
 *   4. rate limit (cheapest rejection before any paid upstream call)
 *   5. routes; every success body is validated against its schema from `@moneta/shared`
 *   6. one error handler that maps errors to the single `ApiError` shape
 */
import { CONTRACT_VERSION, HealthResponse, INSTALL_ID_HEADER } from '@moneta/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import type { Env, Variables } from './env';
import { ProxyServices, type ServiceOptions } from './deps';
import { errorResponse, handleError, sendContract } from './http';
import { MAX_BODY_BYTES, subjectFromHeaders } from './limits';
import { VERSION } from './version';
import { assetRoute } from './routes/asset';
import { catalogRoute } from './routes/catalog';
import { etfRoute } from './routes/etf';
import { recapRoute } from './routes/recap';
import { walletRoute } from './routes/wallet';
import { handleScan } from './scan';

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

  app.use('*', cors({ origin: '*', allowHeaders: ['content-type', INSTALL_ID_HEADER], maxAge: 86400 }));

  // One service bundle per request. Installed before anything else can fail so the error handler and
  // the rate limiter always have what they need.
  app.use('*', async (c, next) => {
    // In a Worker `c.env` carries the real bindings; in tests it is `{}` and `options.env` supplies
    // them. Merging keeps both honest (and lets a test override one binding without losing the rest).
    const env: Env = { ...(options.env ?? {}), ...((c.env ?? {}) as Env) };
    c.set('services', new ProxyServices(env, options));
    await next();
  });

  app.use('*', async (c, next) => {
    const declared = Number(c.req.header('content-length') ?? '0');
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      return errorResponse(c, 413, 'image_too_large', 'That request body is too large.', false);
    }
    await next();
  });

  app.use('*', async (c, next) => {
    if (options.rateLimit === false) return next();
    const { limiter, envForScan: env } = c.var.services;
    if (env.ENVIRONMENT === 'production' && !env.RATE_LIMIT && c.req.path !== '/health') {
      return errorResponse(c, 503, 'internal', 'The proxy rate limiter is unavailable. Please try again later.', true);
    }
    const bucket = c.req.method === 'POST' && c.req.path === '/scan' ? 'scan' : 'standard';
    const decision = await limiter.check(bucket, subjectFromHeaders(c.req.raw.headers, INSTALL_ID_HEADER));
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
  app.get('/assets/:id', (c) => assetRoute(c, c.var.services));
  app.get('/etf/:id', (c) => etfRoute(c, c.var.services));
  app.get('/wallet/:address', (c) => walletRoute(c, c.var.services));
  app.get('/recap/:address', (c) => recapRoute(c, c.var.services));

  app.post(
    '/scan',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: (c) => errorResponse(c, 413, 'image_too_large', 'That request body is too large.', false),
    }),
    (c) => handleScan(c.req.raw, c.var.services.envForScan, { services: c.var.services, maxBodyBytes: MAX_BODY_BYTES }),
  );

  app.notFound((c) => errorResponse(c, 404, 'not_found', `No route for ${c.req.method} ${c.req.path}.`, false));

  app.onError((error, c) => handleError(c, error));

  return app;
}
