import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { isMockApi, monetaApi } from '@/features/api/data-access/moneta-api'
import {
  readSkrClock,
  skrPriceRemainingMs,
  skrPriceTiming,
  type SkrPriceTiming,
  type TimedSkrPrice,
} from '../util/demo-skr-payment'

export const DEMO_SKR_PRICE_KEY = ['moneta', 'prices', 'skr'] as const

type ReceivedSkrPrice = TimedSkrPrice & { receivedAt: ReturnType<typeof readSkrClock> }

export function useDemoSkrPrice(enabled: boolean, reviewedTiming?: SkrPriceTiming) {
  const query = useQuery({
    queryKey: DEMO_SKR_PRICE_KEY,
    queryFn: async ({ signal }): Promise<ReceivedSkrPrice | null> => {
      const startedAt = readSkrClock()
      const quote = await monetaApi.skrPrice(signal)
      const receivedAt = readSkrClock()
      const timing = skrPriceTiming(quote.data.updatedAt, quote.serverDate, startedAt)
      return quote.meta.stale || !timing || skrPriceRemainingMs(timing, receivedAt) <= 0
        ? null
        : { price: quote.data, timing, receivedAt }
    },
    enabled: enabled && !isMockApi,
    refetchInterval: 45_000,
    staleTime: 30_000,
    retry: false,
  })
  const [clock, setClock] = useState(readSkrClock)
  const receivedAt = query.data?.receivedAt
  const now = receivedAt && receivedAt.monotonicMs > clock.monotonicMs ? receivedAt : clock
  const priceTiming = query.data && skrPriceRemainingMs(query.data.timing, now) > 0 ? query.data.timing : undefined
  const reviewExpired = reviewedTiming !== undefined && skrPriceRemainingMs(reviewedTiming, now) <= 0
  const activeReviewTiming = reviewExpired ? undefined : reviewedTiming

  useEffect(() => {
    if (!enabled) return
    const refreshClock = () => setClock(readSkrClock())
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshClock()
    })
    const focus = AppState.addEventListener('focus', refreshClock)
    const current = readSkrClock()
    const remainingMs = Math.min(
      priceTiming ? skrPriceRemainingMs(priceTiming, current) : Infinity,
      activeReviewTiming ? skrPriceRemainingMs(activeReviewTiming, current) : Infinity,
    )
    const timer = Number.isFinite(remainingMs)
      ? setTimeout(refreshClock, Math.max(1, Math.ceil(remainingMs)))
      : undefined
    return () => {
      appState.remove()
      focus.remove()
      clearTimeout(timer)
    }
  }, [activeReviewTiming, clock, enabled, priceTiming])

  const price = enabled && !query.isError && priceTiming ? (query.data ?? undefined) : undefined
  const reason =
    query.data && !priceTiming
      ? 'The SKR price expired.'
      : !isMockApi && query.isPending
        ? 'Checking the SKR price.'
        : 'A current SKR price is unavailable.'
  return { price, reason, reviewExpired }
}
