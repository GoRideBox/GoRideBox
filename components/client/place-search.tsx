'use client'

import { Building2, Church, Crosshair, Landmark, Loader2, MapPin, PenLine, Search, ShoppingBag, Train, Trees, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import useSWR from 'swr'
import { CITY_CENTER, KNOWN_PLACES, type KnownPlace, type MatchLevel, reverseGeocode, searchAddress } from '@/lib/geo'
import type { GeoPoint } from '@/lib/types'
import { cn } from '@/lib/utils'

const CATEGORY_ICON: Record<KnownPlace['category'], typeof Church> = {
  Iglesia: Church,
  Estación: Train,
  Parque: Trees,
  'Centro comercial': ShoppingBag,
  Hito: Landmark,
}

const LEVEL_TITLE: Record<MatchLevel, string> = {
  exacta: 'Direcciones',
  libre: 'Direcciones',
  cruce: 'Cerca de tu dirección (intersección)',
  via: 'Cerca de tu dirección (calle principal)',
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function hasZoneMismatch(typedText: string, resultLabel: string): boolean {
  const t = normalize(typedText)
  const r = normalize(resultLabel)
  const wantsSur = /\bsur\b/.test(t)
  const wantsEste = /\beste\b/.test(t)
  if (wantsSur && !/\bsur\b/.test(r)) return true
  if (wantsEste && !/\beste\b/.test(r)) return true
  return false
}

export function PlaceSearch({
  label,
  marker,
  value,
  onChange,
  isActive,
  onFocusPick,
  allowGeolocation = false,
  fallbackCenter,
}: {
  label: string
  marker: 'A' | 'B'
  value: GeoPoint | null
  onChange: (p: GeoPoint | null) => void
  isActive: boolean
  onFocusPick: () => void
  allowGeolocation?: boolean
  fallbackCenter?: GeoPoint | null
}) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [open, setOpen] = useState(false)
  const [locating, setLocating] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(null)
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(null)

  const { data, isLoading } = useSWR(
    debounced.length >= 6 ? ['geo', debounced] : null,
    () => searchAddress(debounced),
    {
      revalidateOnFocus: false,
      dedupingInterval: 120_000,
    },
  )
  const remote = data?.results ?? []
  const typed = data?.formatted ?? query.trim()
  const firstMismatch = remote[0] ? hasZoneMismatch(typed, remote[0].label) : false
  const approximate = data?.level === 'cruce' || data?.level === 'via' || firstMismatch

  const q = normalize(query.trim())
  const known = (q ? KNOWN_PLACES.filter((p) => normalize(`${p.label} ${p.category}`).includes(q)) : KNOWN_PLACES).slice(0, 6)
  const canUseTyped = query.trim().length >= 4

  function handleInput(v: string) {
    setQuery(v)
    setOpen(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setDebounced(v.trim()), 750)
  }

  function reset() {
    if (blurTimer.current) clearTimeout(blurTimer.current)
    setQuery('')
    setDebounced('')
    setOpen(false)
  }

  function choose(p: GeoPoint) {
    if (hasZoneMismatch(typed, p.label)) {
      chooseApproximate(p)
      return
    }
    onChange({ label: p.label, lat: p.lat, lng: p.lng })
    reset()
  }

  function chooseApproximate(p: GeoPoint) {
    onChange({ label: typed, lat: p.lat, lng: p.lng, manual: true })
    reset()
    onFocusPick()
    toast.info('Ubicamos una referencia cercana. Arrastra el pin al punto exacto.')
  }

  function useTypedText() {
    const guess = remote[0] ?? fallbackCenter ?? { lat: CITY_CENTER[0], lng: CITY_CENTER[1] }
    onChange({ label: typed, lat: guess.lat, lng: guess.lng, manual: true, needsPin: !remote[0] })
    reset()
    onFocusPick()
    toast.info(remote[0] ? 'Ajusta el pin en el mapa a la ubicación exacta.' : 'Toca el mapa para ubicar el pin de tu dirección.')
  }

  function useCurrentLocation() {
    if (!('geolocation' in navigator)) {
      toast.error('Tu navegador no permite obtener la ubicación.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const name = await reverseGeocode(coords.latitude, coords.longitude)
        const fallbackCoords = `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
        onChange({
          label: name ? `Mi ubicación · ${name}` : `Mi ubicación (${fallbackCoords})`,
          lat: coords.latitude,
          lng: coords.longitude,
        })
        reset()
        setLocating(false)
      },
      (err) => {
        setLocating(false)
        toast.error(err.code === err.PERMISSION_DENIED ? 'Permiso de ubicación denegado. Actívalo en tu navegador.' : 'No pudimos obtener tu ubicación. Intenta de nuevo.')
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    )
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-center justify-between text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
        <button
          type="button"
          onClick={onFocusPick}
          className={cn('rounded-md px-1.5 py-0.5 text-[11px] font-normal normal-case transition', isActive ? 'bg-accent/15 text-accent' : 'hover:text-foreground')}
        >
          {isActive ? 'Toca el mapa para ubicar' : 'Ubicar en mapa'}
        </button>
      </label>

      {value ? (
        <div className={cn('flex min-h-11 items-center gap-2.5 rounded-xl border bg-background/60 px-3 py-1.5', value.needsPin ? 'border-warning' : isActive ? 'border-accent' : 'border-input')}>
          <Badge marker={marker} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm">{value.label}</span>
            {value.needsPin ? (
              <span className="text-[11px] text-warning">Falta ubicar el pin en el mapa</span>
            ) : value.manual ? (
              <span className="text-[11px] text-muted-foreground">Dirección escrita · pin ajustable en el mapa</span>
            ) : null}
          </span>
          <button type="button" onClick={() => onChange(null)} className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label={`Quitar ${label.toLowerCase()}`}>
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2">
            <Badge marker={marker} />
          </span>
          <input
            id={id}
            role="combobox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-autocomplete="list"
            autoComplete="off"
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            onFocus={() => {
              if (blurTimer.current) clearTimeout(blurTimer.current)
              setOpen(true)
            }}
            onBlur={() => {
              blurTimer.current = setTimeout(() => setOpen(false), 200)
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
              e.preventDefault()
              if (remote[0] && !approximate) choose(remote[0])
              else if (canUseTyped) useTypedText()
            }}
            placeholder="Ej. Carrera 82A # 41F - 32 sur"
            className={cn(
              'h-11 w-full rounded-xl border bg-background/60 pr-10 pl-11 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-2 focus:ring-accent/25',
              isActive ? 'border-accent' : 'border-input',
            )}
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">
            {isLoading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
          </span>
        </div>
      )}

      {allowGeolocation && !value && (
        <button
          type="button"
          onClick={useCurrentLocation}
          disabled={locating}
          className="flex h-9 items-center justify-center gap-2 self-start rounded-lg border border-accent/30 bg-accent/10 px-3 text-xs font-medium text-accent transition hover:bg-accent/15 disabled:opacity-60"
        >
          {locating ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Crosshair className="size-3.5" aria-hidden />}
          {locating ? 'Obteniendo ubicación…' : 'Usar mi ubicación actual'}
        </button>
      )}

      {open && !value && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-[4.5rem] z-[1100] max-h-80 overflow-auto rounded-xl border border-border bg-popover p-1.5 shadow-2xl">
          {known.length > 0 && <li className="px-2 pt-1 pb-1 text-[11px] tracking-wide text-muted-foreground uppercase">Sitios conocidos</li>}
          {known.map((p) => {
            const Icon = CATEGORY_ICON[p.category]
            return (
              <li key={p.label} role="option" aria-selected={false}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-secondary">
                  <Icon className="size-4 shrink-0 text-accent" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{p.label}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{p.category}</span>
                </button>
              </li>
            )
          })}
          {data?.level && remote.length > 0 && <li className="px-2 pt-2 pb-1 text-[11px] tracking-wide text-muted-foreground uppercase">{LEVEL_TITLE[data.level]}</li>}
          {remote.map((p) => {
            const mismatch = hasZoneMismatch(typed, p.label)
            return (
              <li key={`${p.lat},${p.lng}`} role="option" aria-selected={false}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => (approximate || mismatch ? chooseApproximate(p) : choose(p))}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-secondary"
                >
                  <Building2 className="size-4 shrink-0 text-primary" aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{p.label}</span>
                  {(approximate || mismatch) && <span className="shrink-0 text-[11px] text-muted-foreground">Aprox.</span>}
                </button>
              </li>
            )
          })}
          {isLoading && remote.length === 0 && (
            <li className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Buscando dirección…
            </li>
          )}
          {!isLoading && known.length === 0 && remote.length === 0 && (
            <li className="flex items-center gap-2 px-2 py-2 text-sm text-muted-foreground">
              <MapPin className="size-4" aria-hidden /> {canUseTyped ? 'No encontramos la placa exacta.' : 'Escribe una dirección o toca el mapa.'}
            </li>
          )}
          {canUseTyped && !isLoading && (
            <li role="option" aria-selected={false} className="mt-1 border-t border-border pt-1">
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={useTypedText} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm hover:bg-secondary">
                <PenLine className="size-4 shrink-0 text-accent" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">Usar &quot;{typed}&quot;</span>
                  <span className="text-[11px] text-muted-foreground">Tal como la escribiste · ubicas el pin en el mapa</span>
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function Badge({ marker }: { marker: 'A' | 'B' }) {
  return (
    <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full font-heading text-[11px] font-bold text-background', marker === 'A' ? 'bg-accent' : 'bg-primary text-primary-foreground')}>
      {marker}
    </span>
  )
}