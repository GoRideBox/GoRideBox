'use client'

import { ArrowLeftRight, Bike, Clock, MapPinned, Package, Repeat, Route } from 'lucide-react'
import { useState } from 'react'
import { Card, CardTitle, Segmented } from '@/components/kit'
import { RouteMap } from '@/components/map/route-map'
import type { GeoPoint, Modality, ServiceType } from '@/lib/types'
import { PlaceSearch } from './place-search'

export interface BookingState {
  serviceType: ServiceType
  modality: Modality
  origin: GeoPoint | null
  destination: GeoPoint | null
  notes: string
}

export function BookingCard({
  value,
  onChange,
  path,
  routeSource,
}: {
  value: BookingState
  onChange: (v: BookingState) => void
  path?: [number, number][]
  routeSource?: 'osrm' | 'estimado'
}) {
  const [picking, setPicking] = useState<'origin' | 'destination'>('origin')
  const set = <K extends keyof BookingState>(k: K, v: BookingState[K]) => onChange({ ...value, [k]: v })

  function placePin(target: 'origin' | 'destination', lat: number, lng: number): GeoPoint {
    const current = value[target]
    if (current?.manual) return { label: current.label, lat, lng, manual: true }
    return { label: `Punto en mapa (${lat.toFixed(4)}, ${lng.toFixed(4)})`, lat, lng }
  }

  function pickOnMap(lat: number, lng: number) {
    const keepCurrent = value[picking]?.manual
    const target = !keepCurrent && picking === 'origin' && value.origin && !value.destination ? 'destination' : picking
    onChange({ ...value, [target]: placePin(target, lat, lng) })
    if (target === 'origin' && !value.destination) setPicking('destination')
  }

  return (
    <Card className="flex flex-col gap-5">
      <CardTitle icon={<Route className="size-4" />} title="Solicitar servicio" />

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Tipo de servicio</p>
        <Segmented<ServiceType>
          label="Tipo de servicio"
          value={value.serviceType}
          onChange={(v) => set('serviceType', v)}
          options={[
            { value: 'envio', label: 'Envío (Paquete)', icon: <Package /> },
            { value: 'viaje', label: 'Viaje (Pasajero)', icon: <Bike /> },
          ]}
        />
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Modalidad</p>
        <Segmented<Modality>
          label="Modalidad"
          value={value.modality}
          onChange={(v) => set('modality', v)}
          options={[
            { value: 'punto', label: 'Punto a punto', icon: <MapPinned /> },
            { value: 'espera', label: 'Tiempo de espera', icon: <Clock /> },
            { value: 'idavuelta', label: 'Ida y vuelta', icon: <Repeat /> },
          ]}
        />
      </div>

      <div className="relative flex flex-col gap-3">
        <PlaceSearch
          label="Origen"
          marker="A"
          value={value.origin}
          onChange={(p) => set('origin', p)}
          isActive={picking === 'origin'}
          onFocusPick={() => setPicking('origin')}
          fallbackCenter={value.destination}
          allowGeolocation
        />
        <button
          type="button"
          onClick={() => onChange({ ...value, origin: value.destination, destination: value.origin })}
          disabled={!value.origin && !value.destination}
          className="flex h-8 items-center justify-center gap-1.5 self-center rounded-full border border-border bg-secondary/60 px-3 text-xs text-muted-foreground transition hover:border-accent/40 hover:text-foreground disabled:opacity-40"
          aria-label="Invertir origen y destino"
        >
          <ArrowLeftRight className="size-3.5" aria-hidden /> Invertir
        </button>
        <PlaceSearch label="Destino" marker="B" value={value.destination} onChange={(p) => set('destination', p)} isActive={picking === 'destination'} onFocusPick={() => setPicking('destination')} fallbackCenter={value.origin} />
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border">
        <RouteMap
          className="h-72 w-full md:h-80"
          origin={value.origin}
          destination={value.destination}
          path={path}
          onPick={pickOnMap}
          onDrag={(which, lat, lng) => set(which, placePin(which, lat, lng))}
        />
        <p className="pointer-events-none absolute bottom-2 left-2 z-[500] rounded-lg bg-background/85 px-2 py-1 text-[11px] text-muted-foreground">
          Toca para ubicar {picking === 'origin' ? 'el origen (A)' : 'el destino (B)'} · arrastra los pines
          {routeSource === 'estimado' && ' · distancia estimada'}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="order-notes" className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {value.serviceType === 'envio' ? 'Detalles del paquete' : 'Indicaciones para el conductor'}
        </label>
        <textarea
          id="order-notes"
          rows={2}
          maxLength={240}
          value={value.notes}
          onChange={(e) => set('notes', e.target.value)}
          placeholder={value.serviceType === 'envio' ? 'Ej. sobre con documentos, caja pequeña…' : 'Ej. llevo casco propio, portería norte…'}
          className="w-full resize-none rounded-xl border border-input bg-background/60 px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
      </div>
    </Card>
  )
}
