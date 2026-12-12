import { z } from 'zod';

import { PulseQuote } from './schemas';

export const JarPulseMode = z.enum(['demo', 'mainnet']);
export type JarPulseMode = z.infer<typeof JarPulseMode>;

export const PriceMoveThreshold = z.union([z.literal(3), z.literal(5), z.literal(10)]);
export type PriceMoveThreshold = z.infer<typeof PriceMoveThreshold>;
export const PriceAlertSettings = z.object({ enabled: z.boolean(), threshold: PriceMoveThreshold });
export type PriceAlertSettings = z.infer<typeof PriceAlertSettings>;
export const DEFAULT_PRICE_ALERT_SETTINGS: Readonly<PriceAlertSettings> = { enabled: false, threshold: 5 };
export const MAX_PULSE_QUOTE_AGE_MS = 2 * 60 * 60 * 1000;

// Observations are isolated by plan scope. Deliveries are shared across modes on the device.
export const PriceAlertState = z.object({
  observations: z.record(
    z.string(),
    z.object({ change7d: z.number(), updatedAt: PulseQuote.shape.updatedAt }),
  ),
  lastDeliveredAt: z.record(z.string(), z.number().int().nonnegative()),
  day: z.object({ key: z.string(), count: z.number().int().min(0).max(2) }).nullable(),
});
export type PriceAlertState = z.infer<typeof PriceAlertState>;

const WidgetColumn = PulseQuote.extend({ symbol: z.string().min(1), name: z.string().min(1) });
export type WidgetColumn = z.infer<typeof WidgetColumn>;

export type MonetaBuyLink =
  | `moneta://buy?source=widget&mode=${JarPulseMode}`
  | `moneta://buy?assetId=${string}&amountCents=${number}&mode=${JarPulseMode}&source=price-alert`;
export type MonetaExploreLink = `moneta://explore/${string}`;
export const MONETA_JAR_LINK = 'moneta://jar';

// Native storage carries only display data and a cluster guard. Jar taps resolve the live local
// occurrence in the app, so launcher intents never carry a wallet address or reserve a weekly save.
export const WidgetPayload = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('jar'),
    mode: JarPulseMode,
    nextSave: z.object({
      status: z.enum(['ready', 'done', 'unavailable']),
      day: z.string().min(1),
      name: z.string().min(1).nullable(),
      amountCents: z.number().int().positive().nullable(),
      canReview: z.boolean(),
    }).nullable(),
    columns: z.array(WidgetColumn).max(3),
    updatedAt: PulseQuote.shape.updatedAt.nullable(),
    stale: z.boolean(),
  }),
  z.object({
    kind: z.literal('movers'),
    columns: z.array(WidgetColumn).max(3),
    updatedAt: PulseQuote.shape.updatedAt.nullable(),
    stale: z.boolean(),
  }),
]);
export type WidgetPayload = z.infer<typeof WidgetPayload>;
