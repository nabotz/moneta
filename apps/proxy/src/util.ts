/** Small helpers shared by the proxy modules. */

/** Coerce a Coingecko numeric field (they mix numbers and numeric strings) into a finite number. */
export function num(value: unknown): number | undefined {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/** Round to avoid float noise leaking into JSON (does not change magnitude). */
export function round(value: number, digits = 6): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function chunk<T>(items: T[], size: number): T[][] {
  if (size <= 0) throw new Error('chunk size must be positive');
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** True when `value` is a unix-ms timestamp we can put in a ChartPoint. */
export function isUnixMs(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value % 1 === 0;
}