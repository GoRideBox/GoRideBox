'use client'

import Image from 'next/image'
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
import type { Modality, OrderStatus, ServiceType } from '@/lib/types'

export function BrandMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-tile ring-1 ring-accent/30', className)}
      style={{ width: size, height: size }}
    >
      <Image src="/images/logo-mark.png" alt="GoRideBox" width={size * 2} height={size * 2} className="size-[82%] object-contain" priority />
    </span>
  )
}

export function Avatar({ name, photo, size = 40 }: { name: string; photo: string | null; size?: number }) {
  const initials = name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={photo} alt={`Foto de ${name}`} width={size} height={size} className="shrink-0 rounded-full object-cover ring-2 ring-accent/40" style={{ width: size, height: size }} />
  }
  return (
    <span
      aria-label={`Avatar de ${name}`}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-primary/20 font-heading text-xs font-semibold text-accent ring-2 ring-primary/40"
      style={{ width: size, height: size, fontSize: size * 0.34 }}
    >
      {initials || '?'}
    </span>
  )
}

export function Card({ children, className, strong }: { children: ReactNode; className?: string; strong?: boolean }) {
  return <section className={cn(strong ? 'glass-strong' : 'glass', 'rounded-2xl p-4 md:p-5', className)}>{children}</section>
}

export function CardTitle({ icon, title, action }: { icon?: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
        {icon && <span className="text-accent">{icon}</span>}
        {title}
      </h2>
      {action}
    </div>
  )
}

type BtnVariant = 'primary' | 'ghost' | 'outline' | 'danger' | 'accent'

export function Btn({ variant = 'primary', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const styles: Record<BtnVariant, string> = {
    primary: 'bg-primary text-primary-foreground hover:bg-primary/85 shadow-[0_8px_24px_-12px] shadow-primary',
    accent: 'bg-accent text-accent-foreground hover:bg-accent/85',
    ghost: 'text-muted-foreground hover:bg-secondary hover:text-foreground',
    outline: 'border border-input bg-secondary/60 text-foreground hover:border-accent/50 hover:bg-secondary',
    danger: 'border border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/20',
  }
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        styles[variant],
        className,
      )}
    />
  )
}

export function Field({ label, htmlFor, children, hint }: { label: string; htmlFor: string; children: ReactNode; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const inputBase =
  'h-11 w-full rounded-xl border border-input bg-background/60 px-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25'

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputBase, className)} />
}

export function SelectInput({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputBase, 'appearance-none bg-popover pr-8', className)} />
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T
  onChange: (v: T) => void
  options: { value: T; label: string; icon?: ReactNode; hint?: string }[]
  label: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('grid gap-2', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center text-sm font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-5',
              active
                ? 'border-accent/70 bg-accent/10 text-foreground shadow-[0_0_0_1px] shadow-accent/30'
                : 'border-border bg-secondary/40 text-muted-foreground hover:border-accent/30 hover:text-foreground',
            )}
          >
            {o.icon && <span className={active ? 'text-accent' : ''}>{o.icon}</span>}
            <span className="leading-tight">{o.label}</span>
            {o.hint && <span className="text-[11px] font-normal text-muted-foreground">{o.hint}</span>}
          </button>
        )
      })}
    </div>
  )
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  aceptado: 'Aceptado',
  en_camino: 'En camino',
  completado: 'Completado',
  cancelado: 'Cancelado',
}

export const SERVICE_LABEL: Record<ServiceType, string> = { envio: 'Envío (Paquete)', viaje: 'Viaje (Pasajero)' }

export const MODALITY_LABEL: Record<Modality, string> = {
  punto: 'Punto a punto',
  espera: 'Tiempo de espera',
  idavuelta: 'Ida y vuelta',
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    pendiente: 'border-muted-foreground/30 bg-muted text-muted-foreground',
    aceptado: 'border-primary/50 bg-primary/15 text-foreground',
    en_camino: 'border-accent/50 bg-accent/15 text-accent',
    completado: 'border-accent/30 bg-accent text-accent-foreground',
    cancelado: 'border-destructive/40 bg-destructive/10 text-destructive',
  }
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', styles[status])}>
      {(status === 'en_camino' || status === 'pendiente') && (
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
      )}
      {STATUS_LABEL[status]}
    </span>
  )
}

export function Stat({ label, value, icon }: { label: string; value: ReactNode; icon: ReactNode }) {
  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-accent [&_svg]:size-5">{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="font-heading text-xl font-semibold text-foreground tabular-nums">{value}</p>
      </div>
    </div>
  )
}

export function timeAgo(ts: number) {
  const diff = Math.max(0, Date.now() - ts) / 60_000
  if (diff < 1) return 'hace un momento'
  if (diff < 60) return `hace ${Math.round(diff)} min`
  if (diff < 1440) return `hace ${Math.round(diff / 60)} h`
  return `hace ${Math.round(diff / 1440)} d`
}
