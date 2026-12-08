/**
 * Cloudflare Worker entry point. `wrangler.toml` points `main` here.
 *
 * Keeping the Worker contract (`export default { fetch }`) in its own file means the Hono app in
 * `app.ts` can be imported by Vitest without the Workers runtime.
 */
import { createApp } from './app';
import type { Env } from './env';

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response> {
    const app = createApp();
    return app.fetch(request, env, ctx);
  },
};

export { createApp };