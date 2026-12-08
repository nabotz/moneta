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
  /** Shared limiter for all callers using the same quota. */
  limiter: RateLimiter;
  headers?: HeadersInit;
  beforeAttempt?: () => Promise<void>;
  onAttempt?: () => void;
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
    label: string,
  ) {
    super(`HTTP ${status} from ${label}`);
    this.name = 'HttpError';
  }
}

const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

/**
 * Fetch JSON with throttling + retries. Returns the parsed body.
 * Throws `HttpError` on a non-retryable status or when retries are exhausted.
 */
export async function fetchJson<T>(url: string, options: HttpOptions): Promise<T> {
  const {
    limiter,
    headers,
    beforeAttempt,
    onAttempt,
    retries = 4,
    backoffMs = 1_500,
    timeoutMs = 30_000,
    label = 'http',
    sleep = defaultSleep,
  } = options;

  for (let attempt = 0; attempt <= retries; attempt++) {
    await beforeAttempt?.();
    await limiter.take();
    let retryAfterMs: number | undefined;
    let failure: string;
    try {
      onAttempt?.();
      const res = await fetch(url, {
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return (await res.json()) as T;

      const retryAfter = res.headers.get('retry-after');
      await res.body?.cancel();
      if (retryAfter) {
        const seconds = Number(retryAfter);
        const milliseconds = Number.isFinite(seconds) ? seconds * 1_000 : Date.parse(retryAfter) - Date.now();
        if (Number.isFinite(milliseconds)) retryAfterMs = Math.max(0, milliseconds);
      }
      throw new HttpError(res.status, label);
    } catch (error) {
      if (error instanceof HttpError) {
        if (!RETRYABLE_STATUS.has(error.status) || attempt === retries) throw error;
        failure = error.message;
      } else {
        failure = `${label} request failed or returned invalid JSON`;
        if (attempt === retries) throw new Error(failure);
      }
    }

    const wait = retryAfterMs ?? backoffMs * 2 ** attempt;
    console.warn(`${failure} — retry ${attempt + 1}/${retries} in ${wait}ms`);
    await sleep(wait);
  }
  throw new Error(`${label} request failed`);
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
