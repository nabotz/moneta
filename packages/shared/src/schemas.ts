// Moneta API contract v1. Owned by the coordinator — request changes, don't edit in a feature branch.
import { z } from 'zod';

export const CONTRACT_VERSION = '1.0.0';
export const ATTRIBUTION = 'Data by CoinGecko API';

// ---------- shared pieces ----------
export const Currency = z.enum(['usd', 'idr', 'eur', 'gbp', 'sgd', 'php', 'ngn', 'inr']);
export type Currency = z.infer<typeof Currency>;

export const AssetType = z.enum(['stock', 'etf', 'commodity']);
export type AssetType = z.infer<typeof AssetType>;

/** Best tradable version of an asset on Solana (highest DEX liquidity across issuers). */
export const SolanaListing = z.object({
  mint: z.string().min(32),
  issuer: z.string(), // e.g. "xStocks", "Backpack Securities"
  coinId: z.string(), // Coingecko coin id of this token, used for /insights and charts
  liquidityUsd: z.number().nonnegative(),
  buyable: z.boolean(), // liquidityUsd >= BUYABLE_MIN_LIQUIDITY_USD
  tokenProgram: z.enum(['token-2022', 'spl-token']),
  decimals: z.number().int().nonnegative(),
});
export type SolanaListing = z.infer<typeof SolanaListing>;
export const BUYABLE_MIN_LIQUIDITY_USD = 100_000;

export const AssetLogoPath = z.string().regex(
  /^\/logos\/\d{1,12}\/(?:large|small|thumb)\/[a-z0-9][a-z0-9_.-]{0,95}\.(?:png|jpe?g|webp|gif)(?:\?\d{1,16})?$/i,
);

export const CatalogEntry = z.object({
  id: z.string(), // Coingecko RWA id, e.g. "apple"
  symbol: z.string(), // "AAPL"
  name: z.string(),
  type: AssetType,
  aliases: z.array(z.string()),
  sector: z.string().optional(),
  leveraged: z.boolean().optional(), // ETFs only
  logoPath: AssetLogoPath.optional(), // relative to the Moneta proxy
  solana: SolanaListing.nullable(), // null = not tradable on Solana yet
});
export type CatalogEntry = z.infer<typeof CatalogEntry>;

export const AssetQuote = z.object({
  price: z.number().nonnegative(),
  currency: Currency,
  change24h: z.number(), // percent
  change7d: z.number(), // percent
  buyable: z.boolean(),
  liquidityUsd: z.number().nonnegative(),
  updatedAt: z.string(), // ISO 8601
});
export type AssetQuote = z.infer<typeof AssetQuote>;

export const Insight = z.object({
  title: z.string(),
  summary: z.string(),
  postedAt: z.string(),
});
export type Insight = z.infer<typeof Insight>;

export const ChartPoint = z.object({ t: z.number().int(), p: z.number() }); // t = unix ms
export const ChartRange = z.enum(['7d', '30d', '1y']);
export type ChartRange = z.infer<typeof ChartRange>;

export const RiskFlags = z.object({
  freezable: z.boolean(),
  pausable: z.boolean(),
  note: z.string(), // one plain-English sentence for the user
});

export const EtfProfile = z.object({
  netAssetsUsd: z.number().nonnegative().optional(),
  expenseRatio: z.number().nonnegative(), // 0.0018 = 0.18%
  dividendYield: z.number().nonnegative().optional(),
  leveraged: z.boolean(),
  sectors: z.array(z.object({ sector: z.string(), weight: z.number() })), // weight 0..1
  holdings: z.array(
    z.object({ symbol: z.string(), name: z.string(), weight: z.number(), assetId: z.string().optional() }),
  ),
  updatedAt: z.string(),
});
export type EtfProfile = z.infer<typeof EtfProfile>;

// ---------- envelope ----------
export const Meta = z.object({
  attribution: z.literal(ATTRIBUTION),
  contractVersion: z.string(),
  stale: z.boolean().optional(), // true when served from cache after an upstream error
});
export const envelope = <T extends z.ZodTypeAny>(data: T) => z.object({ data, meta: Meta });

export const ApiError = z.object({
  error: z.object({
    code: z.enum([
      'bad_request',
      'not_found',
      'rate_limited',
      'upstream_error',
      'vision_failed',
      'image_too_large',
      'internal',
    ]),
    message: z.string(),
    retryable: z.boolean(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;

// ---------- GET /catalog?type=&currency= ----------
export const CatalogItem = CatalogEntry.extend({ quote: AssetQuote.nullable() });
export const CatalogResponse = envelope(z.array(CatalogItem));
export type CatalogItem = z.infer<typeof CatalogItem>;

// ---------- GET /pulse?ids=apple,nvidia&currency=usd ----------
export const MAX_PULSE_IDS = 10;
export const PulseAssetId = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,127}$/);
export const PulseQuote = AssetQuote.pick({ price: true, change7d: true, currency: true }).extend({
  assetId: PulseAssetId,
  price: z.number().positive(),
  updatedAt: z.iso.datetime({ offset: true }),
});
export type PulseQuote = z.infer<typeof PulseQuote>;
// Unavailable or unknown ids have no row. Stale upstream snapshots set meta.stale.
export const PulseResponse = envelope(z.array(PulseQuote).max(MAX_PULSE_IDS));
export type PulseResponse = z.infer<typeof PulseResponse>;

// ---------- GET /prices/skr ----------
export const SKR_PRICE_MAX_AGE_MS = 120_000;
export const SkrPrice = z.object({
  priceUsd: z.number().positive(),
  updatedAt: z.iso.datetime(), // CoinGecko source time, ISO 8601 UTC
});
export type SkrPrice = z.infer<typeof SkrPrice>;
export const SkrPriceResponse = envelope(SkrPrice);

export function isSkrPriceFresh(updatedAt: string, now = Date.now()): boolean {
  const age = now - Date.parse(updatedAt);
  return age >= 0 && age <= SKR_PRICE_MAX_AGE_MS;
}

// ---------- POST /scan ----------
export const MAX_IMAGE_BYTES = 1_000_000;
export const ScanRequest = z.object({
  imageBase64: z.string().min(1), // JPEG, ≤ 1024 px long side, ≤ MAX_IMAGE_BYTES after decoding
  mimeType: z.literal('image/jpeg'),
  currency: Currency.default('usd'),
});
export type ScanRequest = z.infer<typeof ScanRequest>;

export const Relation = z.enum(['makes', 'brand-owner', 'supplier', 'platform', 'retailer', 'theme']);
export const ScanCompany = z.object({
  assetId: z.string(), // always a CatalogEntry.id — never a free-text ticker
  symbol: z.string(),
  name: z.string(),
  relation: Relation,
  why: z.string(), // one plain-English sentence
  confidence: z.number().min(0).max(1),
  quote: AssetQuote.nullable(),
});
export type ScanCompany = z.infer<typeof ScanCompany>;

export const ScanResult = z.object({
  scanId: z.string(),
  seen: z.array(z.object({ label: z.string(), confidence: z.number().min(0).max(1) })),
  companies: z.array(ScanCompany).max(5),
  fallback: z.object({ reason: z.string(), assetIds: z.array(z.string()) }).optional(),
});
export const ScanResponse = envelope(ScanResult);
export type ScanResult = z.infer<typeof ScanResult>;

// ---------- GET /assets/:id?range=&currency= ----------
export const AssetDetail = CatalogEntry.extend({
  quote: AssetQuote.nullable(),
  chart: z.object({ range: ChartRange, points: z.array(ChartPoint) }),
  whyItMoved: z.array(Insight),
  holdersOnchain: z.number().int().nonnegative().optional(),
  risk: RiskFlags,
  etf: EtfProfile.optional(),
});
export const AssetDetailResponse = envelope(AssetDetail);
export type AssetDetail = z.infer<typeof AssetDetail>;

// ---------- GET /etf/:id ----------
export const EtfResponse = envelope(z.object({ assetId: z.string(), profile: EtfProfile, quote: AssetQuote.nullable() }));

// ---------- GET /wallet/:address?currency= ----------
export const WalletHolding = z.object({
  assetId: z.string(),
  symbol: z.string(),
  mint: z.string(),
  amount: z.number().nonnegative(), // UI amount (Token-2022 multiplier applied)
  valueUsd: z.number().nonnegative(),
  avgBuyUsd: z.number().nonnegative().optional(),
  pnlUsd: z.number().optional(),
});
export const WalletSummary = z.object({
  address: z.string(),
  totalUsd: z.number().nonnegative(),
  holdings: z.array(WalletHolding), // only catalog assets (stocks/ETFs/commodities)
  updatedAt: z.string(),
});
export const WalletResponse = envelope(WalletSummary);
export type WalletSummary = z.infer<typeof WalletSummary>;

// ---------- GET /recap/:address ----------
export const RecapItem = z.object({
  assetId: z.string(),
  symbol: z.string(),
  change7d: z.number(),
  topInsight: Insight.nullable(),
});
export const Recap = z.object({ address: z.string(), weekChangePct: z.number(), items: z.array(RecapItem) });
export const RecapResponse = envelope(Recap);
export type Recap = z.infer<typeof Recap>;

// ---------- GET /health ----------
export const HealthResponse = z.object({ ok: z.literal(true), version: z.string(), contractVersion: z.string() });

// ---------- request headers ----------
/** Random UUID generated on first app launch, sent on every request for rate limiting. Not a secret. */
export const INSTALL_ID_HEADER = 'x-moneta-install-id';
