/**
 * Rate limits (T2 spec step 6): 30 scans/day and 300 other calls/hour, counted per install id
 * (header `x-moneta-install-id`) **and** per client IP.
 *
 * Counters live in the `RATE_LIMIT` KV namespace as fixed windows: a key is
 *   `rl:<bucket>:<window-start-unix>:<id>`
 * written with `expirationTtl = window length`, so old windows disappear on their own and a Worker
 * never needs cron cleanup. KV is eventually consistent, so a determined attacker can overshoot by
 * a few requests; that is acceptable for abuse control, and the alternative (Durable Objects) costs
 * more than this hackathon needs.
 *
 * When the binding is missing (local unit tests, a misconfigured deploy) we fail **open** but log —
 * a demo that cannot answer because KV is absent is worse than one that cannot count.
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

  /** Count one request against `subject`; returns the decision and never throws on KV trouble. */
  async hit(bucket: LimitBucket, subject: string): Promise<LimitDecision> {
    const spec = LIMITS[bucket];
    const start = windowStart(this.now(), spec.windowSeconds);
    const resetSeconds = start + spec.windowSeconds - Math.floor(this.now() / 1000);
    if (!this.kv) {
      return { allowed: true, remaining: spec.limit, resetSeconds };
    }
    const key = this.key(bucket, subject, start);
    try {
      const current = Number((await this.kv.get(key)) ?? '0');
      const used = Number.isFinite(current) ? current : 0;
      if (used >= spec.limit) {
        return { allowed: false, remaining: 0, resetSeconds };
      }
      await this.kv.put(key, String(used + 1), { expirationTtl: spec.windowSeconds + 60 });
      return { allowed: true, remaining: spec.limit - used - 1, resetSeconds };
    } catch (error) {
      console.warn('rate-limit: KV unavailable, failing open', error instanceof Error ? error.message : error);
      return { allowed: true, remaining: spec.limit, resetSeconds };
    }
  }

  /**
   * Check every present subject; the strictest wins. Both install id and IP are counted even when one
   * already tripped, so rotating the install id does not reset the IP counter.
   */
  async check(bucket: LimitBucket, subject: LimitSubject): Promise<LimitDecision> {
    const subjects: Array<{ kind: 'install-id' | 'ip'; value: string }> = [];
    if (subject.installId) subjects.push({ kind: 'install-id', value: subject.installId });
    if (subject.ip) subjects.push({ kind: 'ip', value: subject.ip });
    if (subjects.length === 0) {
      // No install id and no IP (local dev): count against a shared anonymous bucket.
      subjects.push({ kind: 'ip', value: 'anonymous' });
    }

    let worst: LimitDecision = { allowed: true, remaining: Number.POSITIVE_INFINITY, resetSeconds: 0 };
    for (const { kind, value } of subjects) {
      const decision = await this.hit(bucket, `${kind}:${value}`);
      if (!decision.allowed) return { ...decision, limitedBy: kind };
      worst = {
        allowed: true,
        remaining: Math.min(worst.remaining, decision.remaining),
        resetSeconds: Math.max(worst.resetSeconds, decision.resetSeconds),
      };
    }
    return worst;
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
  return { installId, ip };
}