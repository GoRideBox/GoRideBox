import { CloudRain, Construction, Flame, Gauge, TrafficCone } from 'lucide-react'
import { DYNAMIC_DESCRIPTIONS, DYNAMIC_LABELS } from '@/lib/pricing'
import type { DynamicReason } from '@/lib/types'
import { cn } from '@/lib/utils'

export const DYNAMIC_ICON: Record<DynamicReason, typeof Gauge> = {
  normal: Gauge,
  demanda: Flame,
  hora_pico: TrafficCone,
  lluvia: CloudRain,
  bloqueo: Construction,
}

export function DynamicBadge({ reason, multiplier, compact }: { reason: DynamicReason; multiplier: number; compact?: boolean }) {
  const Icon = DYNAMIC_ICON[reason]
  const active = reason !== 'normal'
  if (compact) {
    return (
      <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium', active ? 'bg-accent/15 text-accent' : 'bg-muted text-muted-foreground')}>
        <Icon className="size-3" aria-hidden /> {multiplier.toFixed(1)}x
      </span>
    )
  }
  return (
    <div
      role="status"
      className={cn('flex items-start gap-3 rounded-xl border p-3', active ? 'border-accent/40 bg-accent/10' : 'border-border bg-secondary/40')}
    >
      <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', active ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground')}>
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center justify-between gap-2 text-sm font-medium">
          {active ? `Tarifa dinámica: ${DYNAMIC_LABELS[reason]}` : DYNAMIC_LABELS[reason]}
          <span className={cn('font-heading tabular-nums', active ? 'text-accent' : 'text-muted-foreground')}>{multiplier.toFixed(1)}x</span>
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">{DYNAMIC_DESCRIPTIONS[reason]}</p>
      </div>
    </div>
  )
}
