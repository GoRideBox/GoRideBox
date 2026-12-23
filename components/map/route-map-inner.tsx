'use client'

import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { CITY_CENTER } from '@/lib/geo'
import type { GeoPoint } from '@/lib/types'

function pin(color: string, letter: string) {
  return L.divIcon({
    className: '',
    iconSize: [34, 42],
    iconAnchor: [17, 40],
    html: `<div style="position:relative;width:34px;height:42px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))">
      <svg viewBox="0 0 34 42" width="34" height="42"><path d="M17 41C17 41 32 26 32 16A15 15 0 0 0 2 16C2 26 17 41 17 41Z" fill="${color}" stroke="#030712" stroke-width="2"/></svg>
      <span style="position:absolute;top:7px;left:0;width:34px;text-align:center;font:700 13px system-ui;color:#030712">${letter}</span>
    </div>`,
  })
}

const ORIGIN_ICON = pin('#06b6d4', 'A')
const DEST_ICON = pin('#2563eb', 'B')

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) })
  return null
}

function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap()
  const key = points.map((p) => p.join(',')).join('|')
  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) map.flyTo(points[0], 15, { duration: 0.6 })
    else map.flyToBounds(L.latLngBounds(points), { padding: [40, 40], duration: 0.6, maxZoom: 16 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map])
  return null
}

export interface RouteMapProps {
  origin: GeoPoint | null
  destination: GeoPoint | null
  path?: [number, number][]
  onPick?: (lat: number, lng: number) => void
  onDrag?: (which: 'origin' | 'destination', lat: number, lng: number) => void
  className?: string
}

export default function RouteMapInner({ origin, destination, path, onPick, onDrag, className }: RouteMapProps) {
  const points = useMemo(
    () => [origin, destination].filter(Boolean).map((p) => [p!.lat, p!.lng] as [number, number]),
    [origin, destination],
  )

  return (
    <MapContainer center={CITY_CENTER} zoom={12} scrollWheelZoom className={className} attributionControl>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        className="map-tiles-dark"
      />
      {onPick && <ClickHandler onPick={onPick} />}
      <FitBounds points={points} />
      {path && path.length > 1 && (
        <>
          <Polyline positions={path} pathOptions={{ color: '#030712', weight: 9, opacity: 0.7 }} />
          <Polyline positions={path} pathOptions={{ color: '#06b6d4', weight: 5 }} />
        </>
      )}
      {origin && (
        <Marker
          position={[origin.lat, origin.lng]}
          icon={ORIGIN_ICON}
          draggable={!!onDrag}
          eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); onDrag?.('origin', ll.lat, ll.lng) } }}
        />
      )}
      {destination && (
        <Marker
          position={[destination.lat, destination.lng]}
          icon={DEST_ICON}
          draggable={!!onDrag}
          eventHandlers={{ dragend: (e) => { const ll = e.target.getLatLng(); onDrag?.('destination', ll.lat, ll.lng) } }}
        />
      )}
    </MapContainer>
  )
}
