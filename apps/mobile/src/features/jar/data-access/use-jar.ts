import { type CatalogItem } from '@moneta/shared'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { createMMKV, useMMKVString } from 'react-native-mmkv'

import { isMockApi } from '@/features/api/data-access/moneta-api'
import { useCatalog, useRecap, useWalletSummary } from '@/features/api/data-access/use-moneta-api'
import { ATTRIBUTION_LABEL } from '@/features/api/util/attribution-copy'

import { AFTER_TRANSITION_DELAY_MS } from '@/features/jar-pulse/util/resume-refresh'
import { localWeekKey } from '../util/jar-calendar'
import { parseJarBasket, validateJarPlan, type JarMode, type JarPlan } from '../util/jar-plan'
import { confirmedJarReceipts, type JarBuyReceipt } from '../util/jar-receipts'
import {
  applyJarPlan,
  carryJarBudget,
  getNextJarSave,
  prepareJarBuy,
  reconcileJarReceipts,
  type JarBuyRoute,
  type JarSaveInputs,
} from '../util/jar-save'
import { scopeJarRecap, valueDemoJar, valueDemoPortfolio, valueMainnetJar } from '../util/jar-valuation'
import { jarReminderManager } from './expo-jar-reminders'
import type { JarReminderStatus } from './jar-reminders'
import { decodeJarState, jarStorageKey, readJarState, writeJarState } from './jar-store'

const storage = createMMKV({ id: 'moneta-jar' })
const emptyReceipts: readonly JarBuyReceipt[] = []

export type UseJarOptions = {
  walletAddress?: string
  mode: JarMode
  receipts?: readonly JarBuyReceipt[]
  proposedTargets?: string | string[]
  pendingOccurrenceId?: string
  reminders?: typeof jarReminderManager
  observeOnly?: boolean
  clockEnabled?: boolean
}

export function useJar({
  walletAddress = '',
  mode,
  receipts = emptyReceipts,
  proposedTargets,
  pendingOccurrenceId,
  reminders = jarReminderManager,
  observeOnly = false,
  clockEnabled = true,
}: UseJarOptions) {
  const scope = useMemo(() => ({ walletAddress, mode }), [walletAddress, mode])
  const key = walletAddress ? jarStorageKey(scope) : 'disconnected'
  const [stored] = useMMKVString(key, storage)
  const storedState = useMemo(() => decodeJarState(stored, scope), [stored, scope])
  const confirmedReceipts = useMemo(() => confirmedJarReceipts(receipts, scope), [receipts, scope])
  const state = useMemo(
    () => reconcileJarReceipts(storedState, scope, confirmedReceipts),
    [storedState, scope, confirmedReceipts],
  )
  const [now, setNow] = useState(() => new Date())

  const catalog = useCatalog({ currency: 'usd' })
  const liveAddress = mode === 'mainnet' && !isMockApi ? walletAddress : ''
  const wallet = useWalletSummary(liveAddress, 'usd')
  const recap = useRecap(liveAddress)
  const assets = useMemo(() => new Map(catalog.data?.data.map((item) => [item.id, item])), [catalog.data])
  const catalogIds = useMemo(() => new Set(assets.keys()), [assets])
  const catalogStatus = getCatalogStatus(mode, catalog)
  const planStatus = state.plan.targets.length === 0 ? null : validateJarPlan(state.plan, catalogIds)
  const sampleQuotes = mode === 'demo' && isMockApi

  const saveInputs = useCallback(
    (date: Date, plan: JarPlan) => {
      const valuation =
        mode === 'demo'
          ? valueDemoJar(plan.targets, assets, confirmedReceipts, date, catalogStatus === 'ready', sampleQuotes)
          : valueMainnetJar(plan.targets, assets, wallet, walletAddress, date)
      return { scope, now: date, catalog: assets, catalogStatus, valuation, sampleQuotes, pendingOccurrenceId }
    },
    [assets, catalogStatus, confirmedReceipts, mode, pendingOccurrenceId, sampleQuotes, scope, wallet, walletAddress],
  )
  const inputs = useMemo(() => saveInputs(now, state.plan), [now, saveInputs, state.plan])
  const nextSave = useMemo(
    () => (walletAddress ? getNextJarSave(state, inputs) : null),
    [inputs, state, walletAddress],
  )
  const demoPortfolio = useMemo(
    () =>
      mode === 'demo'
        ? valueDemoPortfolio(assets, confirmedReceipts, now, catalogStatus === 'ready', sampleQuotes)
        : null,
    [assets, catalogStatus, confirmedReceipts, mode, now, sampleQuotes],
  )
  const planIsUsable = catalogStatus === 'ready' && planStatus?.ok === true

  useEffect(() => {
    if (!clockEnabled) return
    const clock = setInterval(() => {
      if (AppState.currentState === 'active') setNow(new Date())
    }, 60_000)
    let pendingClock: { cancel: () => void } | undefined
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return
      pendingClock?.cancel()
      const task = setTimeout(() => {
        pendingClock = undefined
        setNow(new Date())
      }, AFTER_TRANSITION_DELAY_MS)
      pendingClock = { cancel: () => clearTimeout(task) }
    })
    return () => {
      pendingClock?.cancel()
      clearInterval(clock)
      subscription.remove()
    }
  }, [clockEnabled])

  useEffect(() => {
    if (!walletAddress || observeOnly) return
    const latest = readJarState(storage, scope)
    let updated = reconcileJarReceipts(latest, scope, confirmedReceipts)
    if (planIsUsable && nextSave?.status === 'below-minimum') updated = carryJarBudget(updated, new Date())
    if (updated !== latest) writeJarState(storage, scope, updated)
  }, [confirmedReceipts, nextSave?.status, now, observeOnly, planIsUsable, scope, walletAddress])

  const weekday = state.plan.reminderEnabled ? state.plan.weekday : null
  const [reminderStatus, setReminderStatus] = useState<JarReminderStatus>('off')
  const reminderSession = useRef<{ active: boolean } | null>(null)
  useEffect(() => {
    if (!walletAddress || observeOnly) return
    const session = { active: true }
    reminderSession.current = session
    let pendingSync: { cancel: () => void } | undefined
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') return
      pendingSync?.cancel()
      const task = setTimeout(() => {
        pendingSync = undefined
        void reminders.sync(weekday).then(showStatus)
      }, AFTER_TRANSITION_DELAY_MS)
      pendingSync = { cancel: () => clearTimeout(task) }
    })
    function showStatus(status: JarReminderStatus) {
      if (session.active) setReminderStatus(status)
    }
    void reminders.sync(weekday).then(showStatus)
    return () => {
      session.active = false
      pendingSync?.cancel()
      subscription.remove()
    }
  }, [observeOnly, reminders, scope, walletAddress, weekday])

  function requestReminderPermission() {
    if (!walletAddress || weekday === null) return
    const session = reminderSession.current
    void reminders.sync(weekday, true).then((status) => {
      if (session?.active) setReminderStatus(status)
    })
  }

  function commitPlan(draft: JarPlan) {
    if (!walletAddress) return { ok: false, error: 'disconnected' } as const
    if (!catalog.data || catalog.isError || catalog.data.meta.stale)
      return { ok: false, error: 'catalog-unavailable' } as const
    const validated = validateJarPlan(draft, catalogIds)
    if (!validated.ok) return validated
    const latest = readJarState(storage, scope)
    const plan = validated.value
    writeJarState(storage, scope, applyJarPlan(latest, plan, new Date()))
    if (plan.reminderEnabled && !latest.plan.reminderEnabled) {
      const session = reminderSession.current
      void reminders.sync(plan.weekday, true).then((status) => {
        if (session?.active) setReminderStatus(status)
      })
    }
    return validated
  }

  function reviewBuy(): JarBuyRoute | null {
    if (!walletAddress) return null
    const latest = readJarState(storage, scope)
    const reconciled = reconcileJarReceipts(latest, scope, confirmedReceipts)
    const result = prepareJarBuy(reconciled, saveInputs(new Date(), reconciled.plan))
    if (result.state !== latest) writeJarState(storage, scope, result.state)
    return result.route
  }

  const targetIds = useMemo(() => new Set(state.plan.targets.map(({ assetId }) => assetId)), [state.plan.targets])
  const thisWeek = localWeekKey(now)
  const demoRecap = useMemo(
    () => confirmedReceipts.filter(({ assetId, confirmedAt }) => targetIds.has(assetId) && localWeekKey(new Date(confirmedAt)) === thisWeek),
    [confirmedReceipts, targetIds, thisWeek],
  )
  const mainnetRecap = scopeJarRecap(recap, inputs.valuation, walletAddress)
  const recapStatus: 'sample-data' | 'stale' | 'ready' | 'error' | 'loading' = isMockApi
    ? 'sample-data'
    : mainnetRecap
      ? mainnetRecap.stale
        ? 'stale'
        : 'ready'
      : recap.isError
        ? 'error'
        : 'loading'
  return {
    connected: Boolean(walletAddress),
    mode,
    plan: state.plan,
    catalog: catalog.data?.data ?? [],
    catalogStatus,
    planError: catalog.data && planStatus && !planStatus.ok ? planStatus.error : null,
    basketProposal:
      proposedTargets !== undefined && catalog.data && !catalog.isError && !catalog.data.meta.stale
        ? parseJarBasket(proposedTargets, catalogIds)
        : null,
    valuation: inputs.valuation,
    latestDemoReceipt: mode === 'demo' ? confirmedReceipts[0] : undefined,
    demoPortfolio,
    nextSave,
    recap:
      mode === 'demo'
        ? { source: 'Demo' as const, receipts: demoRecap }
        : {
            source: ATTRIBUTION_LABEL,
            status: recapStatus,
            data: mainnetRecap,
          },
    reminderStatus: walletAddress ? reminderStatus : 'off',
    requestReminderPermission,
    commitPlan,
    reviewBuy,
    retry: () => Promise.all([catalog.refetch(), ...(liveAddress ? [wallet.refetch(), recap.refetch()] : [])]),
  }
}

function getCatalogStatus(
  mode: JarMode,
  catalog: { data?: { data: CatalogItem[]; meta: { stale?: boolean } }; isError: boolean },
): JarSaveInputs['catalogStatus'] {
  if (mode === 'mainnet' && isMockApi) return 'sample-data'
  if (catalog.data && (catalog.isError || catalog.data.meta.stale)) return 'stale-catalog'
  if (catalog.isError) return 'error'
  if (!catalog.data) return 'loading'
  return 'ready'
}
