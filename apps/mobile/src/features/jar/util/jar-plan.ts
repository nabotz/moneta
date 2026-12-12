import { PriceAlertSettings } from '@moneta/shared'

export type JarMode = 'mainnet' | 'demo'
export type JarScope = { walletAddress: string; mode: JarMode }
export type JarTarget = { assetId: string; weightBps: number }
export type JarPlan = {
  targets: JarTarget[]
  weeklyCents: number
  weekday: number
  reminderEnabled: boolean
  priceAlerts?: PriceAlertSettings
}

export const BASIS_POINTS = 10_000
export const MINIMUM_CENTS = 100

export function emptyJarPlan(): JarPlan {
  return { targets: [], weeklyCents: 0, weekday: 0, reminderEnabled: false }
}

export function isJarCents(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function isWeekday(value: unknown): value is number {
  return isJarCents(value) && value <= 6
}

export function usdToCents(value: number): number | null {
  if (!Number.isFinite(value) || value < 0) return null
  const shifted = Number(`${value}e2`)
  const cents = Math.round(Number.isFinite(shifted) ? shifted : value * 100)
  return isJarCents(cents) ? cents : null
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export type JarValidationError =
  | 'invalid-targets'
  | 'duplicate-asset'
  | 'unknown-asset'
  | 'invalid-weight'
  | 'invalid-total-weight'
  | 'invalid-weekly-amount'
  | 'invalid-weekday'
  | 'invalid-reminder'
  | 'invalid-price-alerts'

export type JarValidation<T> = { ok: true; value: T } | { ok: false; error: JarValidationError }

export function validateJarTargets(value: unknown, catalogIds?: ReadonlySet<string>): JarValidation<JarTarget[]> {
  if (!Array.isArray(value) || value.length > BASIS_POINTS) return { ok: false, error: 'invalid-targets' }

  const seen = new Set<string>()
  const targets: JarTarget[] = []
  let total = 0
  for (const target of value) {
    if (!isRecord(target) || typeof target.assetId !== 'string' || !target.assetId.trim()) {
      return { ok: false, error: 'invalid-targets' }
    }
    const { assetId, weightBps } = target
    if (seen.has(assetId)) return { ok: false, error: 'duplicate-asset' }
    if (catalogIds && !catalogIds.has(assetId)) return { ok: false, error: 'unknown-asset' }
    if (!isJarCents(weightBps) || weightBps === 0 || weightBps > BASIS_POINTS) {
      return { ok: false, error: 'invalid-weight' }
    }
    seen.add(assetId)
    targets.push({ assetId, weightBps })
    total += weightBps
  }
  if (total !== BASIS_POINTS) return { ok: false, error: 'invalid-total-weight' }
  return { ok: true, value: targets }
}

export function validateJarPlan(value: unknown, catalogIds?: ReadonlySet<string>): JarValidation<JarPlan> {
  if (!isRecord(value)) return { ok: false, error: 'invalid-targets' }
  const { weeklyCents, weekday, reminderEnabled, priceAlerts } = value
  if (!isJarCents(weeklyCents)) return { ok: false, error: 'invalid-weekly-amount' }
  if (!isWeekday(weekday)) return { ok: false, error: 'invalid-weekday' }
  if (typeof reminderEnabled !== 'boolean') return { ok: false, error: 'invalid-reminder' }
  const alerts = PriceAlertSettings.optional().safeParse(priceAlerts)
  if (!alerts.success) return { ok: false, error: 'invalid-price-alerts' }
  const targets = validateJarTargets(value.targets, catalogIds)
  if (!targets.ok) return targets
  return {
    ok: true,
    value: {
      targets: targets.value,
      weeklyCents,
      weekday,
      reminderEnabled,
      ...(alerts.data ? { priceAlerts: alerts.data } : {}),
    },
  }
}

export function parseJarBasket(value: string | string[], catalogIds: ReadonlySet<string>): JarValidation<JarTarget[]> {
  if (typeof value !== 'string') return { ok: false, error: 'invalid-targets' }
  try {
    return validateJarTargets(JSON.parse(value), catalogIds)
  } catch {
    return { ok: false, error: 'invalid-targets' }
  }
}
