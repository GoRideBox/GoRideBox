'use client'

import { Banknote, Bike, Clock, Navigation, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Btn, Stat } from '@/components/kit'
import { useStore } from '@/hooks/use-store'
import { formatCop } from '@/lib/pricing'
import type { PublicUser } from '@/lib/types'
import { resetDemoData } from '@/services/dataService'
import { DynamicMonitor } from './dynamic-monitor'
import { OrdersManager } from './orders-manager'
import { PricingEditor } from './pricing-editor'
import { UsersDirectory } from './users-directory'

export function AdminPanel({ user }: { user: PublicUser }) {
  const { orders, users } = useStore()
  const pending = orders.filter((o) => o.status === 'pendiente').length
  const inProgress = orders.filter((o) => ['aceptado', 'en_camino'].includes(o.status)).length
  const revenue = orders.filter((o) => o.status === 'completado').reduce((s, o) => s + o.total, 0)
  const drivers = users.filter((u) => u.role === 'conductor' && u.accountStatus === 'activo')
  const free = drivers.filter((d) => d.availability === 'disponible').length

  return (
    <div className="flex flex-col gap-6">
      <header className="animate-rise flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-balance md:text-3xl">Centro de control</h1>
          <p className="mt-1 text-sm text-muted-foreground">Operación GoRideBox en tiempo real · {user.name}</p>
        </div>
        <Btn
          variant="ghost"
          className="self-start sm:self-auto"
          onClick={() => window.confirm('¿Restablecer los datos de prueba? Se cerrará tu sesión.') && resetDemoData().then(() => toast('Datos de prueba restablecidos'))}
        >
          <RotateCcw /> Restablecer demo
        </Btn>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pendientes" value={pending} icon={<Clock className="size-4" />} />
        <Stat label="En curso" value={inProgress} icon={<Navigation className="size-4" />} />
        <Stat label="Conductores libres" value={`${free}/${drivers.length}`} icon={<Bike className="size-4" />} />
        <Stat label="Recaudo completado" value={formatCop(revenue)} icon={<Banknote className="size-4" />} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
        <DynamicMonitor />
        <PricingEditor />
      </div>

      <OrdersManager />
      <UsersDirectory me={user} />
    </div>
  )
}
