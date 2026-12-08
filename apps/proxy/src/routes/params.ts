/** Shared query parsing for the public routes. */
import { AssetType, ChartRange, Currency } from '@moneta/shared';
import { HttpError } from '../errors';

const DEFAULT_CURRENCY = 'usd' as const;

/** `?currency=` — an unknown code is a client bug, so say so instead of silently using USD. */
export function parseCurrency(value: string | undefined): Currency {
  if (!value) return DEFAULT_CURRENCY;
  const parsed = Currency.safeParse(value.toLowerCase());
  if (!parsed.success) {
    throw new HttpError(
      400,
      'bad_request',
      `Unsupported currency "${value}". Supported: ${Currency.options.join(', ')}.`,
    );
  }
  return parsed.data;
}

/** `?type=` — optional asset-type filter for the catalog. */
export function parseAssetType(value: string | undefined): AssetType | undefined {
  if (!value) return undefined;
  const parsed = AssetType.safeParse(value.toLowerCase());
  if (!parsed.success) {
    throw new HttpError(400, 'bad_request', `Unsupported type "${value}". Supported: ${AssetType.options.join(', ')}.`);
  }
  return parsed.data;
}

/** `?range=` — defaults to 7d, the range every chart in the app opens on. */
export function parseRange(value: string | undefined): ChartRange {
  if (!value) return '7d';
  const parsed = ChartRange.safeParse(value);
  if (!parsed.success) {
    throw new HttpError(400, 'bad_request', `Unsupported range "${value}". Supported: ${ChartRange.options.join(', ')}.`);
  }
  return parsed.data;
}

/** Solana addresses are base58 and 32–44 characters; reject the obvious junk before any upstream call. */
export function parseAddress(value: string): string {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value)) {
    throw new HttpError(400, 'bad_request', 'That does not look like a Solana wallet address.');
  }
  return value;
}

/**
 * Catalog ids are Coingecko RWA slugs. We accept a slightly wider charset than the ids we know
 * today (dots, underscores) so a future listing can never be rejected with `bad_request` — an id
 * that is merely unknown must reach the catalog and come back as a clean 404.
 */
export function parseId(value: string): string {
  if (!/^[a-z0-9][a-z0-9._-]{0,199}$/.test(value)) {
    throw new HttpError(400, 'bad_request', 'That does not look like a catalog id.');
  }
  return value;
}