'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { toast } from 'sonner'
import { useDynamicPricing, useStore, useUsersById } from '@/hooks/use-store'
import { fetchRoute } from '@/lib/geo'
import { quote } from '@/lib/pricing'
import type { PublicUser } from '@/lib/types'
import { createOrder } from '@/services/dataService'
import { BookingCard, type BookingState } from './booking-card'
import { OrderHistory } from './order-history'
import { OrderTracker } from './order-tracker'
import { QuoteSummary } from './quote-summary'

const INITIAL: BookingState = { serviceType: 'envio', modality: 'punto', origin: null, destination: null, notes: '' }

export function ClientPanel({ user }: { user: PublicUser }) {
  const { orders, config } = useStore()
  const usersById = useUsersById()
  const [booking, setBooking] = useState<BookingState>(INITIAL)
  const [submitting, setSubmitting] = useState(false)

  const { origin, destination } = booking
  const { ctx, active, weatherLoading } = useDynamicPricing(origin ? [origin.lat, origin.lng] : undefined)

  const routeKey = origin && destination ? ['route', origin.lat, origin.lng, destination.lat, destination.lng] : null
  const { data: route, isLoading: loadingRoute } = useSWR(routeKey, () => fetchRoute(origin!, destination!), { revalidateOnFocus: false })

  const mine = useMemo(() => orders.filter((o) => o.clientId === user.id), [orders, user.id])
  const current = mine.find((o) => ['pendiente', 'aceptado', 'en_camino'].includes(o.status))
  const history = mine.filter((o) => o !== current)

  const km = route?.km ?? null
  const q = quote(km ?? 0, booking.modality, config, ctx)

  const blocked = current
    ? 'Ya tienes un servicio en curso.'
    : !origin || !destination
      ? 'Selecciona origen y destino para cotizar.'
      : origin.needsPin || destination.needsPin
        ? `Toca el mapa para ubicar el pin del ${origin.needsPin ? 'origen (A)' : 'destino (B)'}.`
        : km !== null && km <= 0
        ? 'El origen y el destino no pueden ser iguales.'
        : undefined

  async function submit() {
    if (!origin || !destination || km === null) return
    setSubmitting(true)
    try {
      await createOrder({ ...booking, origin, destination, distanceKm: km, isRaining: ctx.isRaining })
      toast.success('Solicitud enviada. Buscando conductor…')
      setBooking(INITIAL)
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="animate-rise">
        <h1 className="text-2xl font-semibold text-balance md:text-3xl">Hola, {user.name.split(' ')[0]}</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">¿Qué movemos hoy? Paquetes o pasajeros, siempre en moto.</p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <BookingCard value={booking} onChange={setBooking} path={route?.path} routeSource={route?.source} />
        <div className="flex flex-col gap-6 lg:sticky lg:top-24">
          {current && <OrderTracker order={current} driver={current.driverId ? usersById.get(current.driverId) ?? null : null} />}
          <QuoteSummary
            km={km}
            loadingRoute={loadingRoute || weatherLoading}
            modality={booking.modality}
            config={config}
            base={q.base}
            multiplier={active.multiplier}
            reason={active.reason}
            total={q.total}
            canSubmit={!blocked && km !== null && !loadingRoute}
            submitting={submitting}
            blockedReason={blocked}
            onSubmit={submit}
          />
          <OrderHistory orders={history} />
        </div>
      </div>
    </div>
  )
}
