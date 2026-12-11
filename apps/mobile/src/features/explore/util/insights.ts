import type { Insight } from '@moneta/shared'

/** True when the item has a title we can print and a date we can show under it. */
export function isSourcedInsight(insight: Insight | null | undefined): insight is Insight {
  if (!insight) return false
  if (typeof insight.title !== 'string' || insight.title.trim().length === 0) return false
  if (typeof insight.postedAt !== 'string' || !Number.isFinite(Date.parse(insight.postedAt))) return false
  return true
}

/**
 * Keep distinct, displayable stories in the order supplied by the source.
 */
export function sourcedInsights(list: readonly Insight[] | null | undefined): Insight[] {
  if (!list?.length) return []
  const seen = new Set<string>()
  const kept: Insight[] = []
  for (const insight of list) {
    if (!isSourcedInsight(insight)) continue
    const key = `${insight.title.trim()}-${insight.postedAt}`
    if (seen.has(key)) continue
    seen.add(key)
    kept.push({ ...insight, title: insight.title.trim(), summary: insight.summary.trim() })
  }
  return kept
}
