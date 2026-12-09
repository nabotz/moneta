import { isLocalWeekKey } from '../util/jar-calendar'
import {
  BASIS_POINTS,
  emptyJarPlan,
  isJarCents,
  isRecord,
  MINIMUM_CENTS,
  usdToCents,
  validateJarPlan,
  type JarScope,
} from '../util/jar-plan'
import { isConfirmationTimestamp } from '../util/jar-receipts'
import type { JarState, JarWeek } from '../util/jar-save'

export type JarStorage = {
  getString(key: string): string | undefined
  set(key: string, value: string): void
}

function parseWeek(value: unknown): JarWeek | null {
  if (!isRecord(value) || !isJarCents(value.amountCents)) return null
  const { kind, amountCents, carryCents, assetId, intentId, signature, confirmedAt } = value
  if (kind === 'carried') {
    return amountCents > 0 && amountCents < MINIMUM_CENTS ? { kind, amountCents } : null
  }
  if (
    typeof assetId !== 'string' ||
    !assetId.trim() ||
    amountCents < MINIMUM_CENTS ||
    !isJarCents(carryCents) ||
    carryCents >= amountCents
  ) {
    return null
  }
  if (kind === 'review') return { kind, assetId, amountCents, carryCents }
  if (
    kind === 'confirmed' &&
    typeof intentId === 'string' &&
    intentId &&
    typeof signature === 'string' &&
    signature &&
    isConfirmationTimestamp(confirmedAt)
  ) {
    return { kind, assetId, amountCents, carryCents, intentId, signature, confirmedAt }
  }
  return null
}

export function decodeJarState(serialized: string | undefined, scope: JarScope): JarState {
  const state: JarState = { version: 1, plan: emptyJarPlan(), weeks: {} }
  if (!serialized) return state
  try {
    const data: unknown = JSON.parse(serialized)
    if (!isRecord(data)) return state
    if (data.version === 1) {
      const plan = validateJarPlan(data.plan)
      if (plan.ok) state.plan = plan.value
      if (isRecord(data.weeks)) {
        for (const [key, value] of Object.entries(data.weeks)) {
          const week = parseWeek(value)
          if (week && isLocalWeekKey(key)) state.weeks[key] = week
        }
      }
    } else if (
      data.version === undefined &&
      data.network === scope.mode &&
      Array.isArray(data.targets) &&
      typeof data.weeklyUsd === 'number' &&
      data.weeklyUsd >= 0
    ) {
      const plan = validateJarPlan({
        targets: data.targets.map((target: unknown) => {
          if (!isRecord(target) || typeof target.weight !== 'number' || target.weight <= 0 || target.weight > 1) {
            return null
          }
          return { assetId: target.assetId, weightBps: Math.round(target.weight * BASIS_POINTS) }
        }),
        weeklyCents: usdToCents(data.weeklyUsd),
        weekday: data.weekday,
        reminderEnabled: false,
      })
      if (plan.ok) state.plan = plan.value
    }
  } catch {
    return state
  }
  return state
}

export function jarStorageKey({ walletAddress, mode }: JarScope) {
  return `state:${mode}:${walletAddress}`
}

export function readJarState(storage: JarStorage, scope: JarScope) {
  return decodeJarState(storage.getString(jarStorageKey(scope)), scope)
}

export function writeJarState(storage: JarStorage, scope: JarScope, state: JarState) {
  storage.set(jarStorageKey(scope), JSON.stringify(state))
}
