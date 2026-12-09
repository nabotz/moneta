import type { CatalogItem } from '@moneta/shared'

import { localWeekKey, nextJarDate } from './jar-calendar'
import { isJarCents, MINIMUM_CENTS, type JarPlan, type JarScope } from './jar-plan'
import type { JarBuyReceipt } from './jar-receipts'
import { chooseJarAsset, getUsdQuote, type JarValuation } from './jar-valuation'

type JarReview = {
  kind: 'review'
  assetId: string
  amountCents: number
  carryCents: number
}
type JarConfirmation = Omit<JarReview, 'kind'> & {
  kind: 'confirmed'
  intentId: string
  signature: string
  confirmedAt: string
}
export type JarWeek = JarReview | JarConfirmation | { kind: 'carried'; amountCents: number }
export type JarState = { version: 1; plan: JarPlan; weeks: Record<string, JarWeek> }

export type JarBuyRoute = {
  pathname: '/buy'
  params: { assetId: string; amountCents: string; jarOccurrenceId: string }
}
type SaveStatus =
  | 'empty-plan'
  | 'loading'
  | 'error'
  | 'stale-catalog'
  | 'stale-holdings'
  | 'unpriced-holdings'
  | 'missing-quotes'
  | 'no-eligible-asset'
  | 'no-positive-gap'
  | 'below-minimum'
  | 'carried'
  | 'invalid-plan'
  | 'invalid-budget'
  | 'sample-data'

type SaveBase = { week: string; nextDate: Date; availableCents: number | null }
export type JarNextSave = SaveBase &
  (
    | { status: SaveStatus }
    | { status: 'ready' | 'review'; assetId: string; amountCents: number }
    | { status: 'confirmed'; receipt: JarConfirmation }
  )

export function jarOccurrenceId(scope: JarScope, week: string) {
  return `jar:${scope.mode}:${scope.walletAddress}:${week}`
}

function findCarry(weeks: JarState['weeks'], week: string) {
  let carry = BigInt(0)
  for (const [key, entry] of Object.entries(weeks)) {
    if (key > week) continue
    carry += BigInt(entry.kind === 'carried' ? entry.amountCents : -entry.carryCents)
  }
  return Number(carry > BigInt(0) ? carry : BigInt(0))
}

export function applyJarPlan(state: JarState, plan: JarPlan, now: Date): JarState {
  const week = localWeekKey(now)
  if (state.plan.weeklyCents === plan.weeklyCents || state.weeks[week]?.kind !== 'carried') {
    return { ...state, plan }
  }

  const weeks = { ...state.weeks }
  delete weeks[week]
  return { ...state, plan, weeks }
}

export function carryJarBudget(state: JarState, now: Date): JarState {
  const week = localWeekKey(now)
  if (!state.plan.targets.length || state.plan.weeklyCents === 0 || state.weeks[week]) return state
  const available = findCarry(state.weeks, week) + state.plan.weeklyCents
  if (available >= MINIMUM_CENTS) return state
  return {
    ...state,
    weeks: { ...state.weeks, [week]: { kind: 'carried', amountCents: state.plan.weeklyCents } },
  }
}

export type JarSaveInputs = {
  scope: JarScope
  now: Date
  catalog: ReadonlyMap<string, CatalogItem>
  catalogStatus: 'ready' | 'loading' | 'error' | 'stale-catalog' | 'sample-data'
  valuation: JarValuation
  sampleQuotes?: boolean
  pendingOccurrenceId?: string
}

export function getNextJarSave(state: JarState, input: JarSaveInputs): JarNextSave {
  const { scope, now, catalog, catalogStatus, valuation, sampleQuotes, pendingOccurrenceId } = input
  const { plan, weeks } = state
  const week = localWeekKey(now)
  const occurrence = weeks[week]
  const carry = findCarry(weeks, week)
  const available = carry + (occurrence?.kind === 'carried' ? 0 : plan.weeklyCents)
  const base = { week, nextDate: nextJarDate(now, plan.weekday, Boolean(occurrence)), availableCents: available }
  if (occurrence?.kind === 'confirmed') {
    return { ...base, availableCents: 0, status: 'confirmed', receipt: occurrence }
  }
  if (occurrence?.kind === 'review') {
    return {
      ...base,
      availableCents: occurrence.amountCents,
      status: 'review',
      assetId: occurrence.assetId,
      amountCents: occurrence.amountCents,
    }
  }

  // A submitted T6 review can finish in a later week. A review that reserved carry also remains
  // resumable there so its reserved cents are never reused by two purchases.
  const earlierReview = Object.entries(weeks)
    .filter(
      ([key, entry]) =>
        key < week &&
        entry.kind === 'review' &&
        (entry.carryCents > 0 || pendingOccurrenceId === jarOccurrenceId(scope, key)),
    )
    .sort(([a], [b]) => (a < b ? -1 : 1))[0]
  if (earlierReview?.[1].kind === 'review') {
    const [savedWeek, review] = earlierReview
    return {
      ...base,
      week: savedWeek,
      availableCents: review.amountCents,
      status: 'review',
      assetId: review.assetId,
      amountCents: review.amountCents,
    }
  }

  if (!plan.targets.length) return { ...base, status: 'empty-plan' }
  if (catalogStatus === 'ready' && plan.targets.some(({ assetId }) => !catalog.has(assetId))) {
    return { ...base, status: 'invalid-plan' }
  }
  if (!isJarCents(available)) return { ...base, availableCents: null, status: 'invalid-budget' }
  if (occurrence?.kind === 'carried') return { ...base, status: 'carried' }
  if (available < MINIMUM_CENTS) return { ...base, status: 'below-minimum' }
  if (catalogStatus !== 'ready') return { ...base, status: catalogStatus }
  if (valuation.status !== 'ready') return { ...base, status: valuation.status }

  const listings = plan.targets.filter(({ assetId }) => catalog.get(assetId)?.solana?.buyable)
  const eligible = new Set<string>()
  let missingQuote = false
  for (const { assetId } of listings) {
    const quote = getUsdQuote(catalog.get(assetId), now, sampleQuotes)
    if (quote?.buyable) eligible.add(assetId)
    if (!quote) missingQuote = true
  }
  if (!eligible.size) return { ...base, status: missingQuote ? 'missing-quotes' : 'no-eligible-asset' }
  const assetId = chooseJarAsset(valuation, available, eligible)
  if (!assetId) return { ...base, status: missingQuote ? 'missing-quotes' : 'no-positive-gap' }
  return { ...base, status: 'ready', assetId, amountCents: available }
}

export function prepareJarBuy(state: JarState, input: JarSaveInputs): { state: JarState; route: JarBuyRoute | null } {
  const save = getNextJarSave(state, input)
  if (save.status !== 'ready' && save.status !== 'review') return { state, route: null }
  const { week, assetId, amountCents } = save
  const nextState: JarState =
    save.status === 'review'
      ? state
      : {
          ...state,
          weeks: {
            ...state.weeks,
            [week]: { kind: 'review', assetId, amountCents, carryCents: findCarry(state.weeks, week) },
          },
        }
  return {
    state: nextState,
    route: {
      pathname: '/buy',
      params: { assetId, amountCents: String(amountCents), jarOccurrenceId: jarOccurrenceId(input.scope, week) },
    },
  }
}

export function reconcileJarReceipts(state: JarState, scope: JarScope, receipts: readonly JarBuyReceipt[]): JarState {
  const ids = new Map(Object.keys(state.weeks).map((week) => [jarOccurrenceId(scope, week), week]))
  const credited = Object.values(state.weeks).filter((entry) => entry.kind === 'confirmed')
  const intents = new Set(credited.map((entry) => entry.intentId))
  const signatures = new Set(credited.map((entry) => entry.signature))
  const weeks = { ...state.weeks }
  let changed = false

  for (const receipt of receipts) {
    if (!receipt.jarOccurrenceId || receipt.walletAddress !== scope.walletAddress || receipt.mode !== scope.mode)
      continue
    const week = ids.get(receipt.jarOccurrenceId)
    if (!week) continue
    const review = weeks[week]
    if (
      review?.kind !== 'review' ||
      review.assetId !== receipt.assetId ||
      review.amountCents !== receipt.spentCents ||
      intents.has(receipt.intentId) ||
      signatures.has(receipt.signature)
    ) {
      continue
    }
    const { intentId, signature, confirmedAt } = receipt
    weeks[week] = { ...review, kind: 'confirmed', intentId, signature, confirmedAt }
    intents.add(intentId)
    signatures.add(signature)
    changed = true
  }
  return changed ? { ...state, weeks } : state
}
