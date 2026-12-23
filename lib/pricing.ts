import type { DynamicReason, Modality, Order, PricingConfig, User } from './types'

export const DEFAULT_PRICING: PricingConfig = {
  minFare: 4000,
  minFareMaxKm: 2,
  midFare: 6000,
  midFareMaxKm: 4,
  perKm: 1500,
  waitSurcharge: 3000,
  roundTripMultiplier: 1.8,
  demandMultiplier: 1.3,
  peakMultiplier: 1.4,
  rainMultiplier: 1.5,
  blockadeMultiplier: 1.6,
  manualBlockade: false,
}

export const DYNAMIC_LABELS: Record<DynamicReason, string> = {
  normal: 'Tarifa normal',
  demanda: 'Alta demanda',
  hora_pico: 'Hora pico',
  lluvia: 'Lluvia en la zona',
  bloqueo: 'Marchas / bloqueos / cierres',
}

export const DYNAMIC_DESCRIPTIONS: Record<DynamicReason, string> = {
  normal: 'Sin recargos dinámicos activos.',
  demanda: 'Hay muchos pedidos pendientes por cada conductor disponible.',
  hora_pico: 'Franja de alto tráfico (L–V 6:30–9:00 a.m. y 4:30–7:30 p.m.).',
  lluvia: 'Está lloviendo en tu zona según Open-Meteo.',
  bloqueo: 'Hay marchas, bloqueos o cierres viales reportados por la central.',
}

export function distanceFare(km: number, config: PricingConfig): number {
  if (km <= config.minFareMaxKm) return config.minFare
  if (km <= config.midFareMaxKm) return config.midFare
  return Math.round(km * config.perKm)
}

export function baseFare(km: number, modality: Modality, config: PricingConfig): number {
  const fare = distanceFare(km, config)
  if (modality === 'espera') return fare + config.waitSurcharge
  if (modality === 'idavuelta') return Math.round(fare * config.roundTripMultiplier)
  return fare
}

export function isPeakHour(date: Date): boolean {
  const day = date.getDay()
  if (day === 0 || day === 6) return false
  const minutes = date.getHours() * 60 + date.getMinutes()
  const morning = minutes >= 6 * 60 + 30 && minutes < 9 * 60
  const evening = minutes >= 16 * 60 + 30 && minutes < 19 * 60 + 30
  return morning || evening
}

export interface DynamicConditions {
  isRaining: boolean
  now: Date
  orders: Order[]
  users: Pick<User, 'role' | 'availability' | 'accountStatus'>[]
}

export interface DynamicCondition {
  reason: DynamicReason
  multiplier: number
  active: boolean
}

export function demandRatio(orders: Order[], users: DynamicConditions['users']) {
  const pending = orders.filter((o) => o.status === 'pendiente').length
  const available = users.filter(
    (u) => u.role === 'conductor' && u.availability === 'disponible' && u.accountStatus === 'activo',
  ).length
  return { pending, available, ratio: pending / Math.max(available, 1) }
}

export function evaluateConditions(config: PricingConfig, c: DynamicConditions): DynamicCondition[] {
  const { ratio } = demandRatio(c.orders, c.users)
  return [
    { reason: 'demanda', multiplier: config.demandMultiplier, active: ratio > 3 },
    { reason: 'hora_pico', multiplier: config.peakMultiplier, active: isPeakHour(c.now) },
    { reason: 'lluvia', multiplier: config.rainMultiplier, active: c.isRaining },
    { reason: 'bloqueo', multiplier: config.blockadeMultiplier, active: config.manualBlockade },
  ]
}

/** The highest active multiplier wins; multipliers are never stacked. */
export function resolveDynamic(config: PricingConfig, c: DynamicConditions) {
  const active = evaluateConditions(config, c).filter((x) => x.active)
  if (active.length === 0) return { reason: 'normal' as DynamicReason, multiplier: 1 }
  const top = active.reduce((a, b) => (b.multiplier > a.multiplier ? b : a))
  return { reason: top.reason, multiplier: top.multiplier }
}

export function roundCop(value: number) {
  return Math.round(value / 100) * 100
}

export function quote(km: number, modality: Modality, config: PricingConfig, c: DynamicConditions) {
  const base = baseFare(km, modality, config)
  const dynamic = resolveDynamic(config, c)
  return {
    base,
    multiplier: dynamic.multiplier,
    reason: dynamic.reason,
    total: roundCop(base * dynamic.multiplier),
  }
}

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export function formatCop(value: number) {
  return copFormatter.format(value)
}
