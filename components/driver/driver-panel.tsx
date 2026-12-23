'use client'

import { Bike, CheckCircle2, Inbox, Navigation, Package, Phone, Power, Route } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Avatar, Btn, Card, CardTitle, MODALITY_LABEL, SERVICE_LABEL, StatusBadge, timeAgo } from '@/components/kit'
import { DynamicBadge } from '@/components/dynamic-badge'
import { useStore, useUsersById } from '@/hooks/use-store'
import { wazeUrl } from '@/lib/geo'
import { formatCop } from '@/lib/pricing'
import type { Order, PublicUser } from '@/lib/types'
import { cn } from '@/lib/utils'
import { acceptOrder, setDriverAvailability, updateOrderStatus } from '@/services/dataService'

const run = (p: Promise<unknown>, ok: string) => p.then(() => toast.success(ok)).catch((e) => toast.error((e as Error).message))

export function DriverPanel({ user }: { user: PublicUser }) {
  const { orders } = useStore()
  const usersById = useUsersById()
  const available = user.availability === 'disponible'

  const active = useMemo(() => orders.find((o) => o.driverId === user.id && ['aceptado', 'en_camino'].includes(o.status)), [orders, user.id])
  const pending = useMemo(() => orders.filter((o) => o.status === 'pendiente' && !o.driverId).sort((a, b) => a.createdAt - b.createdAt), [orders])
  const done = useMemo(() => orders.filter((o) => o.driverId === user.id && o.status === 'completado'), [orders, user.id])
  const earnings = done.reduce((s, o) => s + o.total, 0)

  return (
    <div className="flex flex-col gap-6">
      <header className="animate-rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-balance md:text-3xl">Listo para rodar, {user.name.split(' ')[0]}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Bike className="size-4 text-accent" aria-hidden /> {user.motorcycle?.model} · <span className="font-mono text-foreground">{user.motorcycle?.plate}</span>
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          {done.length} servicios · <span className="font-semibold text-foreground tabular-nums">{formatCop(earnings)}</span> cobrados
        </p>
      </header>

      <AvailabilitySwitch available={available} locked={!!active} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
        {active ? <ActiveService order={active} client={usersById.get(active.clientId) ?? null} /> : (
          <Card className="flex flex-col items-center gap-2 py-10 text-center">
            <Route className="size-8 text-muted-foreground" aria-hidden />
            <p className="font-medium">Sin servicio activo</p>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">Acepta una solicitud de la lista. Solo puedes tener un servicio activo a la vez.</p>
          </Card>
        )}

        <Card>
          <CardTitle icon={<Inbox className="size-4" />} title="Solicitudes pendientes" action={<span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs font-medium text-accent">{pending.length}</span>} />
          {!available && !active && <p className="mb-3 rounded-lg bg-secondary/60 px-3 py-2 text-xs text-muted-foreground">Estás como Ocupado. Cámbiate a Disponible para aceptar servicios.</p>}
          {pending.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No hay solicitudes en este momento.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {pending.map((o) => (
                <PendingItem key={o.id} order={o} disabled={!!active || !available} />
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function AvailabilitySwitch({ available, locked }: { available: boolean; locked: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={available}
      disabled={locked}
      onClick={() => run(setDriverAvailability(available ? 'ocupado' : 'disponible'), available ? 'Ahora estás Ocupado' : 'Ahora estás Disponible')}
      className={cn(
        'glass-strong group flex w-full items-center gap-4 rounded-2xl p-4 text-left transition disabled:cursor-not-allowed md:p-5',
        available && 'border-accent/50 shadow-[0_0_40px_-12px] shadow-accent',
      )}
    >
      <span className={cn('flex size-12 shrink-0 items-center justify-center rounded-xl transition', available ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground')}>
        <Power className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-heading text-lg font-semibold">{available ? 'Disponible' : 'Ocupado'}</span>
        <span className="block text-xs leading-relaxed text-muted-foreground">
          {locked ? 'Finaliza tu servicio activo para cambiar de estado.' : available ? 'Recibiendo solicitudes de la zona.' : 'No recibirás nuevas solicitudes.'}
        </span>
      </span>
      <span className={cn('relative h-8 w-14 shrink-0 rounded-full transition', available ? 'bg-accent' : 'bg-muted')}>
        <span className={cn('absolute top-1 size-6 rounded-full bg-foreground shadow transition-all', available ? 'left-7' : 'left-1')} />
      </span>
    </button>
  )
}

function PendingItem({ order, disabled }: { order: Order; disabled: boolean }) {
  const [busy, setBusy] = useState(false)
  const Icon = order.serviceType === 'envio' ? Package : Bike
  return (
    <li className="rounded-xl border border-border bg-background/40 p-3.5 transition hover:border-accent/40">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-accent">
          <Icon className="size-4.5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
            {SERVICE_LABEL[order.serviceType]}
            {order.dynamicReason !== 'normal' && <DynamicBadge compact reason={order.dynamicReason} multiplier={order.dynamicMultiplier} />}
          </p>
          <p className="text-xs text-muted-foreground">{MODALITY_LABEL[order.modality]} · {order.distanceKm} km · {timeAgo(order.createdAt)}</p>
        </div>
        <p className="shrink-0 font-heading text-lg font-bold tabular-nums">{formatCop(order.total)}</p>
      </div>
      <div className="mt-3 flex flex-col gap-1 text-xs">
        <p className="flex items-center gap-2 truncate"><span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />{order.origin.label}</p>
        <p className="flex items-center gap-2 truncate"><span className="size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />{order.destination.label}</p>
        {order.notes && <p className="mt-1 text-muted-foreground italic">“{order.notes}”</p>}
      </div>
      <Btn
        variant="accent"
        className="mt-3 w-full"
        disabled={disabled || busy}
        onClick={() => { setBusy(true); run(acceptOrder(order.id), 'Servicio aceptado').finally(() => setBusy(false)) }}
      >
        <CheckCircle2 /> Aceptar · cobrar {formatCop(order.total)}
      </Btn>
    </li>
  )
}

function ActiveService({ order, client }: { order: Order; client: PublicUser | null }) {
  const heading = order.status === 'aceptado' ? order.origin : order.destination
  const next = order.status === 'aceptado' ? { status: 'en_camino' as const, label: 'En camino', msg: 'Estado: En camino' } : { status: 'completado' as const, label: 'Finalizado', msg: 'Servicio finalizado' }

  return (
    <Card strong className="animate-rise flex flex-col gap-4 border-accent/40">
      <CardTitle icon={<Navigation className="size-4" />} title="Servicio activo" action={<StatusBadge status={order.status} />} />
      <div className="rounded-xl bg-background/50 p-3.5">
        <p className="text-xs tracking-wide text-muted-foreground uppercase">{order.status === 'aceptado' ? 'Recoger en' : 'Entregar en'}</p>
        <p className="mt-0.5 font-medium text-pretty">{heading.label}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {SERVICE_LABEL[order.serviceType]} · {MODALITY_LABEL[order.modality]} · {order.distanceKm} km
        </p>
        {order.notes && <p className="mt-1 text-xs text-muted-foreground italic">“{order.notes}”</p>}
      </div>

      {client && (
        <div className="flex items-center gap-3">
          <Avatar name={client.name} photo={client.photo} size={40} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{client.name}</p>
            <p className="text-xs text-muted-foreground">{client.phone}</p>
          </div>
          <a href={`tel:${client.phone.replace(/\s/g, '')}`} className="flex size-10 items-center justify-center rounded-xl bg-accent/15 text-accent hover:bg-accent/25" aria-label={`Llamar a ${client.name}`}>
            <Phone className="size-4" />
          </a>
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border border-border px-3.5 py-3">
        <span className="text-sm text-muted-foreground">Cobrar en efectivo</span>
        <span className="font-heading text-2xl font-bold tabular-nums">{formatCop(order.total)}</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <a
          href={wazeUrl(heading)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-input bg-secondary/60 px-4 text-sm font-medium transition hover:border-accent/50"
        >
          <Navigation className="size-4 text-accent" aria-hidden /> Abrir ruta en Waze
        </a>
        <Btn className="h-11" onClick={() => run(updateOrderStatus(order.id, next.status), next.msg)}>
          <CheckCircle2 /> {next.label}
        </Btn>
      </div>
    </Card>
  )
}
