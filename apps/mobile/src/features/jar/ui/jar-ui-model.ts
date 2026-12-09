/**
 * Small pure derivations the panel needs on top of the logic lane's output.
 * Kept free of React Native imports so they can be unit tested directly.
 */

import type { JarUiAssetOption, JarUiHoldings, JarUiPlan, JarUiTarget } from './jar-ui-types'

const BASIS_POINTS = 10_000

export type JarUiMixRow = {
  assetId: string
  symbol: string
  name: string
  targetBps: number
  currentBps: number | null
  valueCents: number | null
  simulated: boolean
}

/**
 * Current weights come from the Jar's own holdings only. An asset the user
 * holds outside the plan never shows up in the mix.
 */
export function deriveMixRows(
  targets: readonly JarUiTarget[],
  catalog: readonly JarUiAssetOption[],
  holdings: JarUiHoldings,
): JarUiMixRow[] {
  const assets = new Map(catalog.map((item) => [item.assetId, item]))
  const values = new Map(holdings.items.map((item) => [item.assetId, item]))
  const total = holdings.totalCents
  return targets.map((target) => {
    const asset = assets.get(target.assetId)
    const held = values.get(target.assetId)
    const valueCents = held?.valueCents ?? 0
    return {
      assetId: target.assetId,
      symbol: asset?.symbol ?? held?.symbol ?? target.assetId,
      name: asset?.name ?? held?.name ?? target.assetId,
      targetBps: target.weightBps,
      currentBps: total && total > 0 ? Math.round((valueCents / total) * BASIS_POINTS) : null,
      valueCents: held ? valueCents : null,
      simulated: Boolean(held?.simulated),
    }
  })
}

/** True when at least one held asset reports a simulated value. */
export function hasSimulatedValue(holdings: JarUiHoldings): boolean {
  return holdings.items.some((item) => item.simulated)
}

/** The plan's targets joined for a plain sentence, for example "Apple and Coca-Cola". */
export function describeTargets(targets: readonly JarUiTarget[], catalog: readonly JarUiAssetOption[]): string {
  const assets = new Map(catalog.map((item) => [item.assetId, item]))
  const names = targets.map((target) => assets.get(target.assetId)?.name ?? target.assetId)
  if (names.length === 0) return 'no companies'
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

export function isEmptyPlan(plan: JarUiPlan): boolean {
  return plan.targets.length === 0
}
