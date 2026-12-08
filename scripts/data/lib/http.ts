/**
 * Tiny HTTP helper for the data builders.
 *
 * - Throttles requests (default 4 req/s = 240/min, below the 300/min ceiling the
 *   Coingecko Pro tier allows).
 * - Retries on 429 / 5xx / network errors with exponential backoff, honouring
 *   `Retry-After` when the server sends one.
 * - Never logs headers or keys.
 */

export type HttpOptions = {
  /** Requests per minute allowed by this limiter. */
  perMinute?: number;
  /** Retries after the first attempt. */
  retries?: number;
  /** Base backoff in ms; doubled per attempt. */
  backoffMs?: number;
  /** Max ms to wait for a single request. */
  timeoutMs?: number;
  /** Optional label used in log lines. */
  label?: string;
  /** Injectable sleep, so tests/`--from-samples` never wait. */
  sleep?: (ms: number) => Promise<void>;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class RateLimiter {
  private readonly intervalMs: number;
  private nextAt = 0;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(perMinute: number, sleep: (ms: number) => Promise<void> = defaultSleep) {
    this.intervalMs = Math.ceil(60_000 / perMinute);
    this.sleep = sleep;
  }

  async take(): Promise<void> {
    const now = Date.now();
    const wait = Math.max(0, this.nextAt - now);
    this.nextAt = Math.max(now, this.nextAt) + this.intervalMs;
    if (wait > 0) await this.sleep(wait);
  }
}

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly url: string,
    readonly body: string,
  ) {
    super(`HTTP ${status} for ${url}${body ? `: ${body.slice(0, 200)}` : ''}`);
    this.name = 'HttpError';
  }
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

/**
 * Fetch JSON with throttling + retries. Returns the parsed body.
 * Throws `HttpError` on a non-retryable status or when retries are exhausted.
 */
export async function fetchJson<T>(url: string, options: HttpOptions = {}): Promise<T> {
  const {
    perMinute = 240,
    retries = 4,
    backoffMs = 1_500,
    timeoutMs = 30_000,
    label = 'http',
    sleep = defaultSleep,
  } = options;

  const limiter = new RateLimiter(perMinute, sleep);
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    await limiter.take();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: controller.signal,
      });
      const text = await res.text();
      if (!res.ok) {
        if (RETRYABLE_STATUS.has(res.status) && attempt < retries) {
          const retryAfter = Number(res.headers.get('retry-after'));
          const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1_000 : backoffMs * 2 ** attempt;
          console.warn(`[${label}] ${res.status} ${url} — retry ${attempt + 1}/${retries} in ${wait}ms`);
          await sleep(wait);
          continue;
        }
        throw new HttpError(res.status, url, text);
      }
      return JSON.parse(text) as T;
    } catch (error) {
      lastError = error;
      if (error instanceof HttpError) throw error;
      if (attempt < retries) {
        const wait = backoffMs * 2 ** attempt;
        console.warn(`[${label}] ${(error as Error).message} — retry ${attempt + 1}/${retries} in ${wait}ms`);
        await sleep(wait);
        continue;
      }
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

/** Split an array into fixed-size chunks. */
export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Small CLI helpers shared by every builder. */
export function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

export function flagValue(name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = process.argv.find((arg) => arg.startsWith(prefix));
  return hit?.slice(prefix.length);
}