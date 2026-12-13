import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'

import { isMockApi, monetaApi } from '@/features/api/data-access/moneta-api'
import { skrPriceDeadline, type TimedSkrPrice } from '../util/demo-skr-payment'

export const DEMO_SKR_PRICE_KEY = ['moneta', 'prices', 'skr'] as const

export function useDemoSkrPrice(enabled: boolean, reviewedDeadline?: number) {
  const query = useQuery({
    queryKey: DEMO_SKR_PRICE_KEY,
    queryFn: async ({ signal }): Promise<TimedSkrPrice | null> => {
      const quote = await monetaApi.skrPrice(signal)
      const expiresAt = skrPriceDeadline(quote.data.updatedAt, quote.serverDate, quote.requestStartedAt)
      return quote.meta.stale || expiresAt === undefined || expiresAt <= performance.now()
        ? null
        : { price: quote.data, expiresAt }
    },
    enabled: enabled && !isMockApi,
    refetchInterval: 45_000,
    staleTime: 30_000,
    retry: false,
  })
  const [now, setNow] = useState(() => performance.now())
  const expiry = query.data?.expiresAt ?? 0
  const nextDeadline = Math.min(
    expiry > now ? expiry : Infinity,
    reviewedDeadline !== undefined && reviewedDeadline > now ? reviewedDeadline : Infinity,
  )

  useEffect(() => {
    if (!enabled) return
    const refreshClock = () => setNow(performance.now())
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshClock()
    })
    const timer = Number.isFinite(nextDeadline)
      ? setTimeout(refreshClock, Math.max(1, Math.ceil(nextDeadline - performance.now())))
      : undefined
    return () => {
      subscription.remove()
      clearTimeout(timer)
    }
  }, [enabled, nextDeadline])

  const price = enabled && !query.isError && expiry > now ? (query.data ?? undefined) : undefined
  const reviewExpired = reviewedDeadline !== undefined && now >= reviewedDeadline
  const reason =
    query.data && expiry <= now
      ? 'The SKR price expired.'
      : !isMockApi && query.isPending
        ? 'Checking the SKR price.'
        : 'A current SKR price is unavailable.'
  return { price, reason, reviewExpired }
}
