/**
 * Typed environment of the Moneta proxy Worker.
 *
 * Secrets (`COINGECKO_API_KEY`, `VISION_*`) are **Worker secrets** set by the coordinator with
 * `wrangler secret put` — they are never in `wrangler.toml`, never in git and never returned to
 * a client. `wrangler.toml` declares the bindings and public settings below.
 */

/** The slice of a Workers KV namespace we use (lets tests pass a plain in-memory object). */
export interface KvLike {
  get(key: string, options?: { cacheTtl?: number }): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

/** Workers AI binding surface used by scan. Keep provider output untrusted. */
export interface ScanAiBinding {
  run(
    model: '@cf/google/gemma-4-26b-a4b-it',
    input: AiModels['@cf/google/gemma-4-26b-a4b-it']['inputs'],
    options: { signal: AbortSignal },
  ): Promise<unknown>;
}

export interface Env {
  /** Coingecko Pro API key. Missing => every upstream call fails with `ConfigError`. */
  COINGECKO_API_KEY?: string;
  /** Optional mainnet RPC override. Use a Worker secret when the URL contains a credential. */
  SOLANA_RPC_URL?: string;
  /** Vision model credentials — used by `src/scan/**` (T3), unused by T2 routes. */
  VISION_API_KEY?: string;
  VISION_BASE_URL?: string;
  VISION_MODEL?: string;
  AI?: ScanAiBinding;
  /** Public signing certificate SHA-256 published at /.well-known/assetlinks.json. */
  ANDROID_RELEASE_CERT_SHA256?: string;
  /** Rate-limit counters (KVs are eventually consistent; that is fine for abuse control). */
  RATE_LIMIT?: KvLike;
  /** Set by Wrangler; useful in logs. */
  ENVIRONMENT?: string;
}

/** Hono context variables: one `ProxyServices` bundle per request. */
export interface Variables {
  services: import('./deps').ProxyServices;
  scanDeadline?: number;
}
