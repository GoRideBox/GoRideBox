'use client'

import { Activity, Construction } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardTitle } from '@/components/kit'
import { DYNAMIC_ICON } from '@/components/dynamic-badge'
import { useDynamicPricing, useStore } from '@/hooks/use-store'
import { DYNAMIC_LABELS, demandRatio } from '@/lib/pricing'
import { cn } from '@/lib/utils'
import { updatePricingConfig } from '@/services/dataService'

export function DynamicMonitor() {
  const { config, orders, users } = useStore()
  const { conditions, active, weatherLoading } = useDynamicPricing()
  const { pending, available } = demandRatio(orders, users)
  const auto = conditions.filter((c) => c.reason !== 'bloqueo')

  const detail: Record<string, string> = {
    demanda: `${pending} pendientes / ${available} disponibles`,
    hora_pico: 'L–V 6:30–9:00 · 16:30–19:30',
    lluvia: weatherLoading ? 'Consultando Open-Meteo…' : 'Open-Meteo · Bogotá',
  }

  return (
    <Card strong className="flex flex-col gap-4">
      <CardTitle
        icon={<Activity className="size-4" />}
        title="Monitor de tarifa dinámica"
        action={
          <span className={cn('rounded-full px-2.5 py-1 font-heading text-sm font-bold tabular-nums', active.reason === 'normal' ? 'bg-muted text-muted-foreground' : 'bg-accent text-accent-foreground')}>
            {active.multiplier.toFixed(1)}x
          </span>
        }
      />
      <p className="-mt-2 text-sm text-muted-foreground">
        Aplicando ahora: <span className="font-medium text-foreground">{DYNAMIC_LABELS[active.reason]}</span>. Se usa siempre el multiplicador más alto, sin sumarlos.
      </p>

      <ul className="grid gap-2 sm:grid-cols-3">
        {auto.map((c) => {
          const Icon = DYNAMIC_ICON[c.reason]
          const winning = c.active && active.reason === c.reason
          return (
            <li key={c.reason} className={cn('rounded-xl border p-3 transition', winning ? 'border-accent/60 bg-accent/10' : c.active ? 'border-primary/50 bg-primary/10' : 'border-border bg-background/40')}>
              <div className="flex items-center justify-between">
                <Icon className={cn('size-4', c.active ? 'text-accent' : 'text-muted-foreground')} aria-hidden />
                <span className="text-xs font-semibold tabular-nums">{c.multiplier.toFixed(1)}x</span>
              </div>
              <p className="mt-2 text-sm font-medium">{DYNAMIC_LABELS[c.reason]}</p>
              <p className="text-[11px] text-muted-foreground">{detail[c.reason]}</p>
              <p className={cn('mt-1.5 text-[11px] font-medium', c.active ? 'text-accent' : 'text-muted-foreground')}>{c.active ? (winning ? 'Activa · aplicada' : 'Activa') : 'Inactiva'}</p>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        role="switch"
        aria-checked={config.manualBlockade}
        onClick={() =>
          updatePricingConfig({ manualBlockade: !config.manualBlockade })
            .then(() => toast.success(config.manualBlockade ? 'Recargo por bloqueos desactivado' : 'Recargo por bloqueos activado (1.6x)'))
            .catch((e) => toast.error((e as Error).message))
        }
        className={cn('flex items-center gap-3 rounded-xl border p-3.5 text-left transition', config.manualBlockade ? 'border-destructive/50 bg-destructive/10' : 'border-border bg-background/40 hover:border-accent/40')}
      >
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', config.manualBlockade ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-muted-foreground')}>
          <Construction className="size-4.5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Marchas / Bloqueos / Cierres ({config.blockadeMultiplier.toFixed(1)}x)</span>
          <span className="block text-xs text-muted-foreground">Interruptor maestro manual de la central</span>
        </span>
        <span className={cn('relative h-7 w-12 shrink-0 rounded-full transition', config.manualBlockade ? 'bg-destructive' : 'bg-muted')}>
          <span className={cn('absolute top-1 size-5 rounded-full bg-foreground transition-all', config.manualBlockade ? 'left-6' : 'left-1')} />
        </span>
      </button>
    </Card>
  )
}
