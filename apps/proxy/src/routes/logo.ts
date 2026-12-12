import { AssetLogoPath } from '@moneta/shared';
import type { Context } from 'hono';
import { HttpError } from '../errors';

const CDN_ORIGIN = 'https://coin-images.coingecko.com';
const CDN_PREFIX = '/coins/images/';
const LOCAL_PREFIX = '/logos/';
const MAX_LOGO_BYTES = 256 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export function logoPathFor(source: string | undefined): string | undefined {
  if (!source) return;
  const url = URL.parse(source);
  if (url?.origin !== CDN_ORIGIN || url.username || url.password || !url.pathname.startsWith(CDN_PREFIX)) return;
  const candidate = LOCAL_PREFIX + url.pathname.slice(CDN_PREFIX.length) + url.search;
  return AssetLogoPath.safeParse(candidate).data;
}

export async function logoRoute(c: Context, fetchLogo: typeof fetch): Promise<Response> {
  const path = c.req.path + new URL(c.req.url).search;
  if (!AssetLogoPath.safeParse(path).success) {
    throw new HttpError(404, 'not_found', 'This asset logo is unavailable.');
  }
  const edgeCache = typeof caches === 'undefined' ? undefined : caches.default;
  const key = new Request(new URL(path, c.req.url));
  const cached = await edgeCache?.match(key).catch(() => undefined);
  if (cached) return cached;

  const upstream = await fetchLogo(CDN_ORIGIN + CDN_PREFIX + path.slice(LOCAL_PREFIX.length), {
    // Workerd supports manual redirects without a compatibility flag. Non-2xx is rejected below.
    redirect: 'manual',
    signal: AbortSignal.timeout(3500),
  }).catch(() => undefined);
  const type = upstream?.headers.get('content-type')?.split(';')[0].trim();
  if (!upstream?.ok || !type || !IMAGE_TYPES.has(type) || Number(upstream.headers.get('content-length')) > MAX_LOGO_BYTES) {
    throw new HttpError(404, 'not_found', 'This asset logo is unavailable.');
  }
  const image = await upstream.arrayBuffer();
  if (image.byteLength === 0 || image.byteLength > MAX_LOGO_BYTES) {
    throw new HttpError(404, 'not_found', 'This asset logo is unavailable.');
  }
  const response = new Response(image, {
    headers: {
      'cache-control': 'public, max-age=604800',
      'content-type': type,
      'x-content-type-options': 'nosniff',
    },
  });
  if (edgeCache) await edgeCache.put(key, response.clone()).catch(() => undefined);
  return response;
}
