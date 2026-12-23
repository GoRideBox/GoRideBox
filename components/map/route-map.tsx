'use client'

import dynamic from 'next/dynamic'
import type { RouteMapProps } from './route-map-inner'

export const RouteMap = dynamic<RouteMapProps>(() => import('./route-map-inner'), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-popover" aria-label="Cargando mapa" />,
})
