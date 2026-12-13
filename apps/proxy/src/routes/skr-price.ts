import { isSkrPriceFresh, SkrPriceResponse, type SkrPrice } from '@moneta/shared';
import type { Context } from 'hono';
import { cacheKey, TTL } from '../cache';
import type { ProxyServices } from '../deps';
import { errorResponse, meta, sendContract } from '../http';

const PRICE_KEY = cacheKey('prices', 'skr', 'usd');

export async function skrPriceRoute(c: Context, services: ProxyServices): Promise<Response> {
  const cached = await services.cache.read<SkrPrice>(PRICE_KEY);
  if (cached?.fresh && isSkrPriceFresh(cached.value.updatedAt)) {
    return sendContract(c, SkrPriceResponse, { data: cached.value, meta: meta() });
  }

  const price = await services.client.skrPrice();
  if (!price || !isSkrPriceFresh(price.updatedAt)) {
    return errorResponse(c, 503, 'upstream_error', 'A current SKR price is unavailable.', true);
  }
  await services.cache.write(PRICE_KEY, price, TTL.quotes);
  return sendContract(c, SkrPriceResponse, { data: price, meta: meta() });
}
