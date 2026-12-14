/**
 * View models for the Jar screen.
 *
 * These types describe what the UI draws, not how it is produced. The T7 logic
 * lane owns the plan, the gap calculation, persistence and the reminder adapter.
 * `JarUiTarget`/`JarUiPlan` mirror the shared T7 model exactly so a validated
 * logic plan can be passed in unchanged. Money is always integer USD cents and
 * weights are always integer basis points; no view model carries a float price.
 *
 * `jar-ui-model.ts` converts the logic lane's records into these shapes.
 */

export type JarUiTarget = {
  assetId: string
  weightBps: number
}

export type JarUiPlan = {
  targets: JarUiTarget[]
  weeklyCents: number
  /** JavaScript weekday, 0 = Sunday through 6 = Saturday. */
  weekday: number
  reminderEnabled: boolean
  priceAlerts?: import('@moneta/shared').PriceAlertSettings
}

export type JarUiAssetOption = {
  assetId: string
  symbol: string
  name: string
  /** Catalog listing is tradable and above the liquidity floor. */
  buyable: boolean
  leveraged: boolean
  /** Logo path on the Moneta proxy, when CoinGecko has one. */
  logoPath?: string
  priceLabel?: string
  change7d?: number
}

export type JarUiHolding = {
  assetId: string
  symbol: string
  name: string
  valueCents: number
  /** UI amount from the wallet response or a demo receipt. */
  quantityUi?: number
  /** True when the value is simulated (demo quote or demo receipt cost). */
  simulated?: boolean
}

export type JarUiDataState = 'loading' | 'ready' | 'stale' | 'unavailable' | 'error'

/** Holdings of the plan's target assets only. Assets outside the Jar never count. */
export type JarUiHoldings = {
  state: JarUiDataState
  totalCents: number | null
  items: JarUiHolding[]
  message?: string
}

export type JarUiRecapNote = {
  text: string
  /** Source line under the note, for example "Coingecko, 2 days ago". */
  source: string
}

export type JarUiRecapItem = {
  logoPath?: string
  purchase?: { amountCents: number; skr: boolean }
  assetId: string
  symbol: string
  name: string
  /** Seven-day change in percent, when the source provides one. */
  change7d: number | null
  leveraged?: boolean
  note: JarUiRecapNote | null
}

export type JarUiRecap = {
  state: JarUiDataState
  weekChangePct: number | null
  items: JarUiRecapItem[]
  message?: string
}

/**
 * The single manual save this local week would place. `ready` is the only state
 * that offers "Save now"; every other state explains itself in one sentence.
 */
export type JarUiNextSave =
  | { state: 'loading' }
  | {
      state: 'ready'
      assetId: string
      symbol: string
      name: string
      amountCents: number
      /** Passed through to T6 when the logic lane has already chosen the week. */
      jarOccurrenceId?: string
      /** Local date of the planned save, ISO 8601. */
      nextDateIso?: string
    }
  | {
      state: 'in-review'
      nextDateIso?: string
      assetId: string
      symbol: string
      name: string
      amountCents: number
      jarOccurrenceId?: string
    }
  | {
      state: 'confirmed'
      nextDateIso?: string
      assetId: string
      symbol: string
      name: string
      amountCents: number
    }
  | { state: 'empty-plan' }
  | { state: 'below-minimum'; availableCents: number }
  | { state: 'no-eligible-asset'; message?: string }
  | { state: 'stale'; message: string }
  | { state: 'unpriced'; assetIds: string[] }
  | { state: 'error'; message?: string }

export type JarUiReminderState = 'off' | 'scheduled' | 'permission-required' | 'denied' | 'unavailable' | 'error'

export type JarUiReminder = {
  state: JarUiReminderState
  /** True while the app can still open the system permission prompt. */
  canRequest?: boolean
  message?: string
}

export type JarPlanPanelProps = {
  commitError?: boolean
  initialStep?: 'mix' | 'schedule' | 'alerts'
  mode?: import('@moneta/shared').JarPulseMode
  plan: JarUiPlan
  /** Non-null while the target editor is open with uncommitted changes. */
  draft: JarUiPlan | null
  /** Why the editor is open. A basket proposal comes from the Explore route. */
  draftSource?: 'editor' | 'basket'
  catalog: JarUiAssetOption[]
  catalogState?: JarUiDataState
  catalogMessage?: string
  holdings: JarUiHoldings
  recap: JarUiRecap
  nextSave: JarUiNextSave
  reminder: JarUiReminder
  /** Demo or bundled sample data is on screen. */
  isSimulated?: boolean
  settledReceiptId?: string
  latestSkrBuy?: { asset: string; amount: string }
  onEdit(): void
  onDraftChange(next: JarUiPlan): void
  onCommit(next: JarUiPlan): void
  onCancelEdit(): void
  onReviewBuy(next: JarUiNextSave): void
  onRetry(): void
  onRequestReminderPermission?(): void
}
