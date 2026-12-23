'use client'

import { Bike, ClipboardList, Package, Pencil, Trash2, Unlink, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Avatar, Btn, Card, CardTitle, Field, MODALITY_LABEL, STATUS_LABEL, SelectInput, Segmented, StatusBadge, TextInput, timeAgo } from '@/components/kit'
import { useStore, useUsersById } from '@/hooks/use-store'
import { formatCop } from '@/lib/pricing'
import type { Order, OrderStatus, PublicUser } from '@/lib/types'
import { assignOrder, deleteOrder, releaseOrder, updateOrder } from '@/services/dataService'

const run = (p: Promise<unknown>, ok: string) => p.then(() => toast.success(ok)).catch((e) => toast.error((e as Error).message))
type Tab = 'activos' | 'historicos'

export function OrdersManager() {
  const { orders } = useStore()
  const usersById = useUsersById()
  const [tab, setTab] = useState<Tab>('activos')
  const drivers = useMemo(() => [...usersById.values()].filter((u) => u.role === 'conductor' && u.accountStatus === 'activo'), [usersById])

  const list = orders
    .filter((o) => (tab === 'activos' ? ['pendiente', 'aceptado', 'en_camino'].includes(o.status) : ['completado', 'cancelado'].includes(o.status)))
    .sort((a, b) => b.createdAt - a.createdAt)

  return (
    <Card>
      <CardTitle
        icon={<ClipboardList className="size-4" />}
        title="Gestión de pedidos"
        action={
          <div className="w-56">
            <Segmented<Tab> label="Filtrar pedidos" value={tab} onChange={setTab} options={[{ value: 'activos', label: 'Activos' }, { value: 'historicos', label: 'Históricos' }]} />
          </div>
        }
      />
      {list.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">No hay pedidos {tab}.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.map((o) => (
            <OrderRow key={o.id} order={o} client={usersById.get(o.clientId) ?? null} driver={o.driverId ? usersById.get(o.driverId) ?? null : null} drivers={drivers} />
          ))}
        </ul>
      )}
    </Card>
  )
}

function OrderRow({ order, client, driver, drivers }: { order: Order; client: PublicUser | null; driver: PublicUser | null; drivers: PublicUser[] }) {
  const [mode, setMode] = useState<'none' | 'assign' | 'edit'>('none')
  const Icon = order.serviceType === 'envio' ? Package : Bike
  const closed = ['completado', 'cancelado'].includes(order.status)

  return (
    <li className="rounded-xl border border-border bg-background/40 p-3.5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-accent">
            <Icon className="size-4.5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
              <span className="font-mono text-xs text-muted-foreground">#{order.id.slice(-6).toUpperCase()}</span>
              <StatusBadge status={order.status} />
            </p>
            <p className="mt-1 truncate text-sm">{order.origin.label} → {order.destination.label}</p>
            <p className="text-xs text-muted-foreground">
              {MODALITY_LABEL[order.modality]} · {order.distanceKm} km · {order.dynamicMultiplier.toFixed(1)}x · {timeAgo(order.createdAt)} · Cliente: {client?.name ?? '—'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 md:w-56">
          {driver ? (
            <>
              <Avatar name={driver.name} photo={driver.photo} size={32} />
              <div className="min-w-0 flex-1 text-xs">
                <p className="truncate font-medium">{driver.name}</p>
                <p className="font-mono text-muted-foreground">{driver.motorcycle?.plate}</p>
              </div>
            </>
          ) : (
            <p className="flex-1 text-xs text-muted-foreground">Sin conductor</p>
          )}
          <p className="font-heading text-base font-bold tabular-nums">{formatCop(order.total)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
        {!closed && (
          <Btn variant="outline" className="h-8 px-3 text-xs" onClick={() => setMode(mode === 'assign' ? 'none' : 'assign')}>
            <UserPlus /> {driver ? 'Reasignar' : 'Asignar'}
          </Btn>
        )}
        {driver && !closed && (
          <Btn variant="outline" className="h-8 px-3 text-xs" onClick={() => run(releaseOrder(order.id), 'Servicio liberado')}>
            <Unlink /> Liberar
          </Btn>
        )}
        <Btn variant="outline" className="h-8 px-3 text-xs" onClick={() => setMode(mode === 'edit' ? 'none' : 'edit')}>
          <Pencil /> Actualizar
        </Btn>
        <Btn
          variant="danger"
          className="ml-auto h-8 px-3 text-xs"
          onClick={() => window.confirm(`¿Eliminar el pedido #${order.id.slice(-6).toUpperCase()}?`) && run(deleteOrder(order.id), 'Pedido eliminado')}
        >
          <Trash2 /> Eliminar
        </Btn>
      </div>

      {mode === 'assign' && <AssignForm order={order} drivers={drivers} onDone={() => setMode('none')} />}
      {mode === 'edit' && <EditForm order={order} onDone={() => setMode('none')} />}
    </li>
  )
}

function AssignForm({ order, drivers, onDone }: { order: Order; drivers: PublicUser[]; onDone: () => void }) {
  const [driverId, setDriverId] = useState(drivers.find((d) => d.availability === 'disponible')?.id ?? drivers[0]?.id ?? '')
  return (
    <form
      className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end"
      onSubmit={(e) => { e.preventDefault(); run(assignOrder(order.id, driverId), 'Conductor asignado').then(onDone) }}
    >
      <div className="flex-1">
        <Field label="Conductor" htmlFor={`as-${order.id}`}>
          <SelectInput id={`as-${order.id}`} value={driverId} onChange={(e) => setDriverId(e.target.value)} required>
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>{d.name} · {d.motorcycle?.plate} · {d.availability === 'disponible' ? 'Disponible' : 'Ocupado'}</option>
            ))}
          </SelectInput>
        </Field>
      </div>
      <Btn type="submit" disabled={!driverId}>Confirmar</Btn>
    </form>
  )
}

function EditForm({ order, onDone }: { order: Order; onDone: () => void }) {
  const [status, setStatus] = useState<OrderStatus>(order.status)
  const [total, setTotal] = useState(String(order.total))
  const [notes, setNotes] = useState(order.notes)
  return (
    <form
      className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end"
      onSubmit={(e) => { e.preventDefault(); run(updateOrder(order.id, { status, total: Number(total), notes }), 'Pedido actualizado').then(onDone) }}
    >
      <Field label="Estado" htmlFor={`st-${order.id}`}>
        <SelectInput id={`st-${order.id}`} value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </SelectInput>
      </Field>
      <Field label="Valor (COP)" htmlFor={`tt-${order.id}`}>
        <TextInput id={`tt-${order.id}`} type="number" min={0} step={100} value={total} onChange={(e) => setTotal(e.target.value)} required />
      </Field>
      <Field label="Notas" htmlFor={`nt-${order.id}`}>
        <TextInput id={`nt-${order.id}`} maxLength={240} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <Btn type="submit">Guardar</Btn>
    </form>
  )
}
