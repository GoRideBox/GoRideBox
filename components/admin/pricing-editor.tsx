'use client'

import { Save, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Btn, Card, CardTitle, Field, TextInput } from '@/components/kit'
import { useStore } from '@/hooks/use-store'
import type { PricingConfig } from '@/lib/types'
import { updatePricingConfig } from '@/services/dataService'

type EditableKey = 'minFare' | 'minFareMaxKm' | 'midFare' | 'midFareMaxKm' | 'perKm' | 'waitSurcharge' | 'roundTripMultiplier'

const FIELDS: { key: EditableKey; label: string; step: number; suffix: string }[] = [
  { key: 'minFare', label: 'Tarifa mínima', step: 100, suffix: 'COP' },
  { key: 'minFareMaxKm', label: 'Mínima hasta', step: 0.5, suffix: 'km' },
  { key: 'midFare', label: 'Tarifa tramo medio', step: 100, suffix: 'COP' },
  { key: 'midFareMaxKm', label: 'Tramo medio hasta', step: 0.5, suffix: 'km' },
  { key: 'perKm', label: 'Valor por km (después)', step: 50, suffix: 'COP' },
  { key: 'waitSurcharge', label: 'Recargo tiempo de espera', step: 500, suffix: 'COP' },
  { key: 'roundTripMultiplier', label: 'Multiplicador ida y vuelta', step: 0.1, suffix: 'x' },
]

export function PricingEditor() {
  const { config } = useStore()
  return <PricingForm key={FIELDS.map((f) => config[f.key]).join('|')} config={config} />
}

function PricingForm({ config }: { config: PricingConfig }) {
  const [draft, setDraft] = useState(() => Object.fromEntries(FIELDS.map((f) => [f.key, String(config[f.key])])) as Record<EditableKey, string>)
  const [saving, setSaving] = useState(false)
  const dirty = FIELDS.some((f) => Number(draft[f.key]) !== config[f.key])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const patch = Object.fromEntries(FIELDS.map((f) => [f.key, Number(draft[f.key])])) as Partial<PricingConfig>
    if ((patch.minFareMaxKm ?? 0) >= (patch.midFareMaxKm ?? 0)) return toast.error('El tramo medio debe ser mayor que el tramo mínimo.')
    if ((patch.roundTripMultiplier ?? 0) < 1) return toast.error('El multiplicador de ida y vuelta debe ser al menos 1.')
    setSaving(true)
    try {
      await updatePricingConfig(patch)
      toast.success('Tarifas actualizadas')
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardTitle icon={<SlidersHorizontal className="size-4" />} title="Parámetros de tarifa" />
      <form onSubmit={save} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          {FIELDS.map((f) => (
            <Field key={f.key} label={`${f.label} (${f.suffix})`} htmlFor={`pf-${f.key}`}>
              <TextInput
                id={`pf-${f.key}`}
                type="number"
                inputMode="decimal"
                min={0}
                step={f.step}
                required
                value={draft[f.key]}
                onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                className="tabular-nums"
              />
            </Field>
          ))}
        </div>
        <Btn type="submit" disabled={!dirty || saving}>
          <Save /> Guardar tarifas
        </Btn>
      </form>
    </Card>
  )
}
