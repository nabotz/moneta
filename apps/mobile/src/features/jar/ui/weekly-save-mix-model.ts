import { requireCatalogBuy } from '../../buy/util/buy-values'
import type { useJar } from '../data-access/use-jar'
import { isJarCents, MINIMUM_CENTS, validateJarTargets, type JarScope } from '../util/jar-plan'
import { jarOccurrenceId } from '../util/jar-save'
import { getUsdQuote } from '../util/jar-valuation'

export type WeeklySaveReview = { occurrenceId: string; assetId: string; amountCents: number }

export function estimateWeeklySaveMix(
  jar: Pick<ReturnType<typeof useJar>, 'catalog' | 'catalogStatus' | 'nextSave' | 'plan' | 'planError' | 'valuation'>,
  scope: JarScope,
  review: WeeklySaveReview,
  { sample, now }: { sample: boolean; now: number },
) {
  const { nextSave, valuation } = jar
  const { assetId, amountCents, occurrenceId } = review
  const { rows, totalCents } = valuation
  if (
    nextSave?.status !== 'review' ||
    occurrenceId !== jarOccurrenceId(scope, nextSave.week) ||
    assetId !== nextSave.assetId ||
    amountCents !== nextSave.amountCents ||
    jar.catalogStatus !== 'ready' ||
    jar.planError ||
    valuation.status !== 'ready' ||
    !isJarCents(amountCents) ||
    amountCents < MINIMUM_CENTS ||
    !isJarCents(totalCents) ||
    totalCents === 0 ||
    !isJarCents(totalCents + amountCents) ||
    !validateJarTargets(rows).ok ||
    (sample && scope.mode !== 'demo') ||
    rows.length !== jar.plan.targets.length ||
    rows.some((row, index) => {
      const target = jar.plan.targets[index]
      return row.assetId !== target.assetId || row.weightBps !== target.weightBps
    })
  ) {
    return null
  }

  const catalog = new Map(jar.catalog.map((asset) => [asset.id, asset]))
  const selected = catalog.get(assetId)
  if (!selected || !rows.some((row) => row.assetId === assetId)) return null
  try {
    requireCatalogBuy(selected, { sample, now })
  } catch {
    return null
  }

  const afterTotalCents = totalCents + amountCents
  const valuationDate = new Date(now)
  let currentCentsSeen = 0
  let estimatedCentsSeen = 0
  const mix = []
  for (const row of rows) {
    const company = catalog.get(row.assetId)
    const { valueCents, quantityUi, basis } = row
    if (
      !company ||
      !isJarCents(valueCents) ||
      !Number.isFinite(quantityUi) ||
      quantityUi < 0 ||
      valueCents > totalCents - currentCentsSeen ||
      (quantityUi === 0 && valueCents !== 0) ||
      (basis === null && quantityUi !== 0) ||
      (basis !== null && basis !== (scope.mode === 'demo' ? 'demo-quote' : 'wallet')) ||
      (basis === 'demo-quote' && !getUsdQuote(company, valuationDate, sample))
    ) {
      return null
    }

    const estimatedCents = valueCents + (row.assetId === assetId ? amountCents : 0)
    mix.push({
      company,
      targetBps: row.weightBps,
      current: mixShare(currentCentsSeen, valueCents, totalCents),
      after: mixShare(estimatedCentsSeen, estimatedCents, afterTotalCents),
    })
    currentCentsSeen += valueCents
    estimatedCentsSeen += estimatedCents
  }
  return currentCentsSeen === totalCents ? { selectedName: selected.name, rows: mix } : null
}

// Round cumulative boundaries in plan order so the labels in each mix add up to 100%.
function mixShare(priorCents: number, valueCents: number, totalCents: number) {
  const total = BigInt(totalCents)
  const round = (cents: number) => (BigInt(cents) * 100n + total / 2n) / total
  return {
    fraction: valueCents / totalCents,
    percent: Number(round(priorCents + valueCents) - round(priorCents)),
  }
}
