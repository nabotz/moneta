/**
 * Small pure derivations the panel needs on top of the logic lane's output.
 * Kept free of React Native imports so they can be unit tested directly.
 */

import type { RingSlice } from '../util/jar-ring'
import type { JarUiAssetOption, JarUiHoldings, JarUiPlan, JarUiTarget } from './jar-ui-types'

const BASIS_POINTS = 10_000

export type JarUiListRow = {
  assetId: string
  symbol: string
  name: string
  logoPath?: string
  /** Share of the Jar today, or of the plan before the first save. */
  shareBps: number | null
  valueCents: number | null
}

export function deriveJarRingMix(
  targets: readonly JarUiTarget[],
  { state, items }: JarUiHoldings,
): { preview: boolean; slices: RingSlice[] } {
  if (state !== 'ready' && state !== 'stale') return { preview: false, slices: [] }

  const preview = items.length === 0
  const slices = preview
    ? targets.map(({ assetId, weightBps }) => ({ assetId, weight: weightBps }))
    : items.map(({ assetId, valueCents }) => ({ assetId, weight: valueCents }))
  return { preview, slices }
}

/**
 * One list for the Jar: every holding by value, then planned companies not bought yet. Before the first save
 * the shares are the plan's targets, which the ring previews.
 */
export function deriveJarRows(
  targets: readonly JarUiTarget[],
  catalog: readonly JarUiAssetOption[],
  holdings: JarUiHoldings,
): JarUiListRow[] {
  const assets = new Map(catalog.map((item) => [item.assetId, item]))
  const total = holdings.totalCents
  const held = [...holdings.items].sort((a, b) => b.valueCents - a.valueCents)
  const preview = held.length === 0
  const rows: JarUiListRow[] = held.map((item) => {
    const asset = assets.get(item.assetId)
    return {
      assetId: item.assetId,
      symbol: asset?.symbol ?? item.symbol,
      name: asset?.name ?? item.name,
      logoPath: asset?.logoPath,
      shareBps: total && total > 0 ? Math.round((item.valueCents / total) * BASIS_POINTS) : null,
      valueCents: item.valueCents,
    }
  })
  const heldIds = new Set(held.map((item) => item.assetId))
  for (const target of [...targets].sort((a, b) => b.weightBps - a.weightBps)) {
    if (heldIds.has(target.assetId)) continue
    const asset = assets.get(target.assetId)
    rows.push({
      assetId: target.assetId,
      symbol: asset?.symbol ?? target.assetId,
      name: asset?.name ?? target.assetId,
      logoPath: asset?.logoPath,
      shareBps: preview ? target.weightBps : total && total > 0 ? 0 : null,
      valueCents: null,
    })
  }
  return rows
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
