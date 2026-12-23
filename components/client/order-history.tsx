'use client'

import { Bike, History, Package } from 'lucide-react'
import { Card, CardTitle, MODALITY_LABEL, StatusBadge, timeAgo } from '@/components/kit'
import { DynamicBadge } from '@/components/dynamic-badge'
import { formatCop } from '@/lib/pricing'
import type { Order } from '@/lib/types'

export function OrderHistory({ orders }: { orders: Order[] }) {
  return (
    <Card>
      <CardTitle icon={<History className="size-4" />} title="Historial de servicios" action={<span className="text-xs text-muted-foreground">{orders.length}</span>} />
      {orders.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Aún no tienes servicios anteriores.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-border">
          {orders.map((o) => {
            const Icon = o.serviceType === 'envio' ? Package : Bike
            return (
              <li key={o.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-accent">
                  <Icon className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{o.origin.label} → {o.destination.label}</p>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    {MODALITY_LABEL[o.modality]} · {o.distanceKm} km · {timeAgo(o.createdAt)}
                    {o.dynamicReason !== 'normal' && <DynamicBadge compact reason={o.dynamicReason} multiplier={o.dynamicMultiplier} />}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="text-sm font-semibold tabular-nums">{formatCop(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
