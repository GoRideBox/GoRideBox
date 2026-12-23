'use client'

import { useMemo, useSyncExternalStore } from 'react'
import useSWR from 'swr'
import { CITY_CENTER, fetchIsRaining } from '@/lib/geo'
import { evaluateConditions, resolveDynamic } from '@/lib/pricing'
import { getServerSnapshot, getSnapshot, subscribe, toPublicUser } from '@/services/dataService'

export function useStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

export function useSession() {
  const state = useStore()
  return useMemo(() => {
    const user = state.users.find((u) => u.id === state.sessionUserId)
    return user ? toPublicUser(user) : null
  }, [state.users, state.sessionUserId])
}

export function useUsersById() {
  const { users } = useStore()
  return useMemo(() => new Map(users.map((u) => [u.id, toPublicUser(u)])), [users])
}

export function useRain(coords: [number, number] = CITY_CENTER) {
  const key = ['rain', coords[0].toFixed(2), coords[1].toFixed(2)]
  const { data, isLoading } = useSWR(key, () => fetchIsRaining(coords), {
    refreshInterval: 10 * 60_000,
    revalidateOnFocus: false,
  })
  return { isRaining: data ?? false, isLoading }
}

export function useDynamicPricing(coords?: [number, number]) {
  const { config, orders, users } = useStore()
  const { isRaining, isLoading } = useRain(coords)
  const { data: now = new Date() } = useSWR('clock', () => new Date(), { refreshInterval: 60_000 })
  return useMemo(() => {
    const ctx = { isRaining, now, orders, users }
    return {
      ctx,
      conditions: evaluateConditions(config, ctx),
      active: resolveDynamic(config, ctx),
      weatherLoading: isLoading,
    }
  }, [config, orders, users, isRaining, now, isLoading])
}
