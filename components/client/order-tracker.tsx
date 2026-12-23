'use client'

import { Check, Phone, Radar, X } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, Btn, Card, CardTitle, MODALITY_LABEL, SERVICE_LABEL, StatusBadge, timeAgo } from '@/components/kit'
import { formatCop } from '@/lib/pricing'
import type { Order, OrderStatus, PublicUser } from '@/lib/types'
import { cn } from '@/lib/utils'
import { cancelOrder } from '@/services/dataService'

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'pendiente', label: 'Pendiente' },
  { status: 'aceptado', label: 'Aceptado' },
  { status: 'en_camino', label: 'En camino' },
  { status: 'completado', label: 'Completado' },
]

export function OrderTracker({ order, driver }: { order: Order; driver: PublicUser | null }) {
  const current = STEPS.findIndex((s) => s.status === order.status)

  return (
    <Card strong className="animate-rise flex flex-col gap-5">
      <CardTitle icon={<Radar className="size-4" />} title="Seguimiento en vivo" action={<StatusBadge status={order.status} />} />

      <ol className="grid grid-cols-4 gap-1" aria-label="Progreso del pedido">
        {STEPS.map((s, i) => {
          const done = i < current
          const now = i === current
          return (
            <li key={s.status} className="flex flex-col items-center gap-2 text-center" aria-current={now ? 'step' : undefined}>
              <div className="flex w-full items-center">
                <span className={cn('h-0.5 flex-1', i === 0 ? 'opacity-0' : i <= current ? 'bg-accent' : 'bg-border')} />
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold transition',
                    done && 'border-accent bg-accent text-accent-foreground',
                    now && 'border-accent bg-accent/15 text-accent ring-4 ring-accent/15',
                    !done && !now && 'border-border text-muted-foreground',
                  )}
                >
                  {done ? <Check className="size-4" aria-hidden /> : i + 1}
                </span>
                <span className={cn('h-0.5 flex-1', i === STEPS.length - 1 ? 'opacity-0' : i < current ? 'bg-accent' : 'bg-border')} />
              </div>
              <span className={cn('text-[11px] leading-tight', now ? 'font-medium text-foreground' : 'text-muted-foreground')}>{s.label}</span>
            </li>
          )
        })}
      </ol>

      <div className="flex flex-col gap-2 rounded-xl bg-background/50 p-3 text-sm">
        <p className="flex items-center gap-2"><span className="size-2 rounded-full bg-accent" aria-hidden /><span className="truncate">{order.origin.label}</span></p>
        <p className="flex items-center gap-2"><span className="size-2 rounded-full bg-primary" aria-hidden /><span className="truncate">{order.destination.label}</span></p>
        <p className="mt-1 text-xs text-muted-foreground">
          {SERVICE_LABEL[order.serviceType]} · {MODALITY_LABEL[order.modality]} · {order.distanceKm} km · {timeAgo(order.createdAt)}
        </p>
      </div>

      {driver ? (
        <div className="flex items-center gap-3 rounded-xl border border-border p-3">
          <Avatar name={driver.name} photo={driver.photo} size={44} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{driver.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {driver.motorcycle?.model} · <span className="font-mono text-foreground">{driver.motorcycle?.plate}</span>
            </p>
          </div>
          <a href={`tel:${driver.phone.replace(/\s/g, '')}`} className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent hover:bg-accent/25" aria-label={`Llamar a ${driver.name}`}>
            <Phone className="size-4" />
          </a>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="relative flex size-2"><span className="absolute size-full animate-ping rounded-full bg-accent opacity-60" /><span className="relative size-2 rounded-full bg-accent" /></span>
          Buscando un conductor cercano…
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="font-heading text-2xl font-bold tabular-nums">{formatCop(order.total)}</p>
        {order.status === 'pendiente' && (
          <Btn variant="danger" onClick={() => cancelOrder(order.id).then(() => toast('Pedido cancelado')).catch((e) => toast.error((e as Error).message))}>
            <X /> Cancelar
          </Btn>
        )}
      </div>
    </Card>
  )
}
