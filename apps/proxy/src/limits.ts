/**
 * Rate limits: 30 scans/day and 300 other calls/hour, counted per install id
 * (header `x-moneta-install-id`), or per client IP when no install id is supplied.
 *
 * Counters live in the `RATE_LIMIT` KV namespace as fixed windows: a key is
 *   `rl:<bucket>:<window-start-unix>:<id>`
 * written with an expiration TTL, so old windows disappear on their own. KV's eventual
 * consistency and per-key write limits mean these counters are approximate.
 *
 * Local development may run without KV. The router requires the binding for production traffic.
 */
import type { KvLike } from './env';
import { HttpError } from './errors';

export type LimitBucket = 'scan' | 'standard';

interface WindowSpec {
  limit: number;
  windowSeconds: number;
}

export const LIMITS: Record<LimitBucket, WindowSpec> = {
  scan: { limit: 30, windowSeconds: 24 * 60 * 60 },
  standard: { limit: 300, windowSeconds: 60 * 60 },
};

/** Request bodies are small (a ≤1024 px JPEG); anything bigger is not our client. */
export const MAX_BODY_BYTES = 1_500_000;

export interface LimitSubject {
  /** `x-moneta-install-id`, when the app sent one. */
  installId?: string;
  /** Client IP from `CF-Connecting-IP`. */
  ip?: string;
}

export interface LimitDecision {
  allowed: boolean;
  /** Requests left in this window (best effort). */
  remaining: number;
  /** Seconds until the current window resets. */
  resetSeconds: number;
  /** Which subject tripped the limit — handy in logs and tests. */
  limitedBy?: 'install-id' | 'ip';
}

function windowStart(now: number, windowSeconds: number): number {
  return Math.floor(now / 1000 / windowSeconds) * windowSeconds;
}

export class RateLimiter {
  constructor(
    private readonly kv: KvLike | undefined,
    private readonly now: () => number = () => Date.now(),
  ) {}

  private key(bucket: LimitBucket, subject: string, start: number): string {
    return `rl:${bucket}:${start}:${subject}`;
  }

  /** Count one request with at most one KV write. The install quota follows the device across IPs. */
  async check(bucket: LimitBucket, subject: LimitSubject): Promise<LimitDecision> {
    const spec = LIMITS[bucket];
    const now = this.now();
    const start = windowStart(now, spec.windowSeconds);
    const resetSeconds = start + spec.windowSeconds - Math.floor(now / 1000);
    if (!this.kv) {
      return { allowed: true, remaining: spec.limit, resetSeconds };
    }
    const kind = subject.installId ? 'install-id' : 'ip';
    const key = this.key(bucket, `${kind}:${subject.installId || subject.ip || 'anonymous'}`, start);
    try {
      const current = Number((await this.kv.get(key)) ?? '0');
      const used = Number.isFinite(current) ? current : 0;
      if (used >= spec.limit) {
        return { allowed: false, remaining: 0, resetSeconds, limitedBy: kind };
      }
      await this.kv.put(key, String(used + 1), { expirationTtl: spec.windowSeconds + 60 });
      return { allowed: true, remaining: spec.limit - used - 1, resetSeconds };
    } catch (error) {
      console.warn('rate-limit: KV unavailable, failing open', error instanceof Error ? error.message : error);
      return { allowed: true, remaining: spec.limit, resetSeconds };
    }
  }

  /** Throws the contract's `rate_limited` 429 — `retryable: true` so the app backs off and retries. */
  static enforce(decision: LimitDecision): void {
    if (decision.allowed) return;
    throw new HttpError(
      429,
      'rate_limited',
      'Too many requests from this device. Please try again later.',
      true,
    );
  }
}

export function subjectFromHeaders(headers: Headers, installIdHeader: string): LimitSubject {
  const installId = headers.get(installIdHeader)?.trim() || undefined;
  const ip = headers.get('CF-Connecting-IP')?.trim() || undefined;
  return { installId: installId && installId.length <= 128 ? installId : undefined, ip };
}
