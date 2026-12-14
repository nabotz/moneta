import type { useJar } from '../data-access/use-jar'
import type { JarNextSave } from '../util/jar-save'
import { formatCents, formatDateLabel } from './jar-ui-format'
import type { JarUiAssetOption, JarUiHoldings, JarUiNextSave, JarUiRecap } from './jar-ui-types'

type JarView = ReturnType<typeof useJar>

export function holdingsView(valuation: JarView['valuation'] | NonNullable<JarView['demoPortfolio']>): JarUiHoldings {
  const status =
    'status' in valuation ? valuation.status : valuation.totalCents === null ? 'unpriced-holdings' : 'ready'
  const state = status === 'unpriced-holdings' ? 'unavailable' : status === 'stale-holdings' ? 'stale' : status
  return {
    state,
    totalCents: valuation.totalCents,
    items: valuation.rows.flatMap(({ assetId, name, symbol, valueCents, quantityUi, basis }) =>
      quantityUi > 0 && valueCents !== null
        ? [
            {
              assetId,
              name,
              symbol,
              valueCents,
              quantityUi,
              simulated: basis === 'demo-cost' || basis === 'demo-quote',
            },
          ]
        : [],
    ),
  }
}

export function nextSaveView(next: JarNextSave | null, catalog: JarUiAssetOption[]): JarUiNextSave {
  switch (next?.status) {
    case 'empty-plan':
      return { state: 'empty-plan' }
    case 'ready':
    case 'review':
    case 'confirmed': {
      const { assetId, amountCents } = next.status === 'confirmed' ? next.receipt : next
      const item = catalog.find((entry) => entry.assetId === assetId)
      return {
        state: next.status === 'review' ? 'in-review' : next.status,
        assetId,
        amountCents,
        symbol: item?.symbol ?? assetId,
        name: item?.name ?? assetId,
        nextDateIso: next.nextDate.toISOString(),
      }
    }
    case 'below-minimum':
    case 'carried':
      return { state: 'below-minimum', availableCents: next.availableCents ?? 0 }
    case 'stale-catalog':
    case 'stale-holdings':
      return { state: 'stale', message: 'Refresh the catalog and holdings before the next save.' }
    case 'missing-quotes':
    case 'unpriced-holdings':
      return { state: 'unpriced', assetIds: [] }
    case 'no-eligible-asset':
    case 'no-positive-gap':
      return { state: 'no-eligible-asset' }
    case 'invalid-budget':
      return { state: 'error', message: 'Edit your plan to choose a valid weekly amount.' }
    case 'invalid-plan':
      return { state: 'error', message: 'Edit your plan to choose assets still in the catalog.' }
    case 'sample-data':
      return { state: 'error', message: 'This Mainnet save requires live market data.' }
    case 'error':
      return { state: 'error' }
    default:
      return { state: 'loading' }
  }
}

export function recapView(recap: JarView['recap'], catalog: JarUiAssetOption[]): JarUiRecap {
  if (recap.receipts) {
    return {
      state: 'ready',
      weekChangePct: null,
      items: recap.receipts.map((receipt) => {
        const item = catalog.find(({ assetId }) => assetId === receipt.assetId)
        return {
          assetId: receipt.intentId,
          logoPath: item?.logoPath,
          purchase: { amountCents: receipt.spentCents, skr: Boolean(receipt.skrPayment) },
          symbol: item?.symbol ?? receipt.assetId,
          name: item?.name ?? receipt.assetId,
          change7d: null,
          leveraged: item?.leveraged,
          note: { text: `${formatCents(receipt.spentCents)} simulated purchase`, source: 'Demo' },
        }
      }),
    }
  }
  const state = recap.status === 'sample-data' ? 'unavailable' : recap.status
  return {
    state,
    weekChangePct: recap.data?.weekChangePct ?? null,
    items: (recap.data?.items ?? []).map((item) => ({
      assetId: item.assetId,
      logoPath: catalog.find(({ assetId }) => assetId === item.assetId)?.logoPath,
      symbol: item.symbol,
      name: catalog.find(({ assetId }) => assetId === item.assetId)?.name ?? item.symbol,
      change7d: item.change7d,
      leveraged: catalog.find(({ assetId }) => assetId === item.assetId)?.leveraged,
      note: item.topInsight
        ? {
            text: item.topInsight.summary,
            source: `CoinGecko, ${formatDateLabel(item.topInsight.postedAt)}`,
          }
        : null,
    })),
  }
}
