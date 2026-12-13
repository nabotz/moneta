/**
 * Scan has a daily quota of 30 per install id and per client IP. Other calls have an hourly
 * quota of 300 per install id, using the client IP when no install id is supplied.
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
type LimitKind = 'install-id' | 'ip';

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
  limitedBy?: LimitKind;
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

  /** Check every applicable quota before incrementing the counters. */
  async check(bucket: LimitBucket, subject: LimitSubject): Promise<LimitDecision> {
    const spec = LIMITS[bucket];
    const now = this.now();
    const start = windowStart(now, spec.windowSeconds);
    const resetSeconds = start + spec.windowSeconds - Math.floor(now / 1000);
    const kv = this.kv;
    if (!kv) {
      return { allowed: true, remaining: spec.limit, resetSeconds };
    }

    const subjects: { kind: LimitKind; value: string }[] = [];
    if (subject.installId) subjects.push({ kind: 'install-id', value: subject.installId });
    if (!subject.installId || (bucket === 'scan' && subject.ip)) {
      subjects.push({ kind: 'ip', value: subject.ip || 'anonymous' });
    }

    const counters = await Promise.all(
      subjects.map(async ({ kind, value }) => {
        const key = this.key(bucket, `${kind}:${value}`, start);
        try {
          const current = Number((await kv.get(key)) ?? '0');
          return { kind, key, used: Number.isFinite(current) ? current : 0 };
        } catch (error) {
          console.warn('rate-limit: KV read failed', error instanceof Error ? error.message : error);
          return { kind, key, used: undefined };
        }
      }),
    );
    const exceeded = counters.find(({ used }) => used !== undefined && used >= spec.limit);
    if (exceeded) {
      return { allowed: false, remaining: 0, resetSeconds, limitedBy: exceeded.kind };
    }

    const remaining = await Promise.all(
      counters.map(async ({ key, used }) => {
        if (used === undefined) return spec.limit;
        try {
          await kv.put(key, String(used + 1), { expirationTtl: spec.windowSeconds + 60 });
          return spec.limit - used - 1;
        } catch (error) {
          console.warn('rate-limit: KV write failed', error instanceof Error ? error.message : error);
          return spec.limit;
        }
      }),
    );
    return { allowed: true, remaining: Math.min(...remaining), resetSeconds };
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
