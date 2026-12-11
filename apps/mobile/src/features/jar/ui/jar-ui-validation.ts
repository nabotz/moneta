/**
 * Pure validation and derivation helpers for the Jar screen.
 *
 * The logic lane owns the authoritative plan validation and the gap formula.
 * These helpers exist so the panel can render a fixture plan, bound input
 * ranges and explain an invalid draft before save without importing logic code.
 * They mirror the published rules: integer cents, positive basis points summing
 * to 10,000 and JavaScript weekdays 0 through 6.
 */

import { MAXIMUM_WEEKLY_CENTS, MINIMUM_SAVE_CENTS, WEEKDAY_LABELS } from './jar-ui-format'
import type { JarUiPlan, JarUiTarget } from './jar-ui-types'

export const BASIS_POINTS = 10_000
export const MAXIMUM_TARGETS = 10

export type JarDraftIssue = {
  /** Field the message belongs to, so the editor can place it beside the control. */
  field: 'weekly' | 'weekday' | 'targets' | 'total'
  message: string
}

export function totalWeightBps(targets: readonly JarUiTarget[]): number {
  return targets.reduce((sum, target) => sum + target.weightBps, 0)
}

/** Remaining weight in basis points. Positive means the mix is under 100 percent. */
export function remainingWeightBps(targets: readonly JarUiTarget[]): number {
  return BASIS_POINTS - totalWeightBps(targets)
}

export function validateJarDraft(draft: JarUiPlan, catalogIds?: ReadonlySet<string>): JarDraftIssue[] {
  const issues: JarDraftIssue[] = []
  const { targets, weeklyCents, weekday } = draft

  if (!Number.isInteger(weeklyCents) || weeklyCents < MINIMUM_SAVE_CENTS || weeklyCents > MAXIMUM_WEEKLY_CENTS) {
    issues.push({ field: 'weekly', message: 'Enter a weekly amount from $1 to $10,000.' })
  }
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    issues.push({ field: 'weekday', message: 'Choose a day of the week.' })
  }
  if (targets.length === 0) {
    issues.push({ field: 'targets', message: 'Add at least one company to your mix.' })
  }
  if (targets.length > MAXIMUM_TARGETS) {
    issues.push({ field: 'targets', message: `Keep the mix to ${MAXIMUM_TARGETS} companies or fewer.` })
  }

  const seen = new Set<string>()
  for (const target of targets) {
    if (seen.has(target.assetId)) {
      issues.push({ field: 'targets', message: 'Each company can only appear once in the mix.' })
      break
    }
    seen.add(target.assetId)
  }
  if (targets.some((target) => !Number.isInteger(target.weightBps) || target.weightBps <= 0)) {
    issues.push({ field: 'targets', message: 'Every company needs a share above zero.' })
  }
  if (catalogIds && targets.some((target) => !catalogIds.has(target.assetId))) {
    issues.push({ field: 'targets', message: 'One of these companies is no longer in the catalog.' })
  }
  if (!issues.some((issue) => issue.field === 'targets')) {
    const total = totalWeightBps(targets)
    if (total !== BASIS_POINTS) {
      issues.push({
        field: 'total',
        message:
          total < BASIS_POINTS
            ? `Your mix adds up to ${total / 100}%. Add ${(BASIS_POINTS - total) / 100}% more.`
            : `Your mix adds up to ${total / 100}%. Remove ${(total - BASIS_POINTS) / 100}%.`,
      })
    }
  }
  return issues
}

export function canCommitJarDraft(draft: JarUiPlan, catalogIds?: ReadonlySet<string>): boolean {
  return validateJarDraft(draft, catalogIds).length === 0
}

/** The day sentence in the editor, for example "Every Monday". */
export function describeWeekday(weekday: number): string {
  return `Every ${WEEKDAY_LABELS[weekday] ?? 'week'}`
}

/** Rescales every weight so the mix adds up to exactly 10,000 basis points. */
export function normalizeWeights(targets: readonly JarUiTarget[]): JarUiTarget[] {
  const total = totalWeightBps(targets)
  if (total === 0) return targets.map((target) => ({ ...target }))

  const scaled = targets.map((target) => ({
    assetId: target.assetId,
    exact: (target.weightBps * BASIS_POINTS) / total,
  }))
  const floored = scaled.map((target) => ({ assetId: target.assetId, weightBps: Math.floor(target.exact) }))
  let remainder = BASIS_POINTS - totalWeightBps(floored)
  const order = scaled
    .map((target, index) => ({ index, fraction: target.exact - Math.floor(target.exact) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index)
  for (const { index } of order) {
    if (remainder <= 0) break
    floored[index].weightBps += 1
    remainder -= 1
  }
  return floored
}

export function addAssetToMix(targets: JarUiTarget[], assetId: string): JarUiTarget[] | undefined {
  if (targets.some((target) => target.assetId === assetId)) return
  if (targets.length === 0) return [{ assetId, weightBps: BASIS_POINTS }]

  const largest = targets.reduce((left, right) => (left.weightBps >= right.weightBps ? left : right))
  const weightBps = Math.min(1000, largest.weightBps - 1)
  if (weightBps <= 0) return

  return [
    ...targets.map((target) => (target === largest ? { ...target, weightBps: target.weightBps - weightBps } : target)),
    { assetId, weightBps },
  ]
}
