'use client'

import { Banknote, Loader2, Send } from 'lucide-react'
import { Btn, Card, CardTitle, MODALITY_LABEL } from '@/components/kit'
import { DynamicBadge } from '@/components/dynamic-badge'
import { formatCop } from '@/lib/pricing'
import type { DynamicReason, Modality, PricingConfig } from '@/lib/types'

export function QuoteSummary({
  km,
  loadingRoute,
  modality,
  config,
  base,
  multiplier,
  reason,
  total,
  canSubmit,
  submitting,
  blockedReason,
  onSubmit,
}: {
  km: number | null
  loadingRoute: boolean
  modality: Modality
  config: PricingConfig
  base: number
  multiplier: number
  reason: DynamicReason
  total: number
  canSubmit: boolean
  submitting: boolean
  blockedReason?: string
  onSubmit: () => void
}) {
  const tier =
    km === null ? '—' : km <= config.minFareMaxKm ? `Tarifa mínima (hasta ${config.minFareMaxKm} km)` : km <= config.midFareMaxKm ? `Tramo ${config.minFareMaxKm}–${config.midFareMaxKm} km` : `${formatCop(config.perKm)} × km`
  const modalityNote =
    modality === 'espera' ? `+ ${formatCop(config.waitSurcharge)} recargo por espera` : modality === 'idavuelta' ? `× ${config.roundTripMultiplier} ida y vuelta` : 'Sin recargos de modalidad'

  return (
    <Card strong className="flex flex-col gap-4">
      <CardTitle icon={<Banknote className="size-4" />} title="Resumen en efectivo" />

      <DynamicBadge reason={reason} multiplier={multiplier} />

      <dl className="flex flex-col gap-2.5 text-sm">
        <Row label="Distancia" value={loadingRoute ? <Loader2 className="size-4 animate-spin" aria-label="Calculando" /> : km === null ? '—' : `${km.toFixed(1)} km`} />
        <Row label={tier} value={km === null ? '—' : formatCop(base)} />
        <Row label={MODALITY_LABEL[modality]} value={<span className="text-xs text-muted-foreground">{modalityNote}</span>} />
        <Row label="Multiplicador dinámico" value={`${multiplier.toFixed(1)}x`} />
      </dl>

      <div className="flex items-end justify-between gap-3 border-t border-border pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Total a pagar al conductor</p>
          <p className="font-heading text-3xl font-bold tabular-nums">{km === null ? '—' : formatCop(total)}</p>
        </div>
        <span className="rounded-full bg-accent/15 px-2.5 py-1 text-[11px] font-medium text-accent">Efectivo</span>
      </div>

      <Btn className="h-12 text-base" disabled={!canSubmit || submitting} onClick={onSubmit}>
        {submitting ? <Loader2 className="animate-spin" /> : <Send />} Confirmar solicitud
      </Btn>
      {blockedReason && <p className="text-center text-xs text-muted-foreground">{blockedReason}</p>}
    </Card>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{value}</dd>
    </div>
  )
}
