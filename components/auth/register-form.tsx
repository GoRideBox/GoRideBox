'use client'

import { Bike, KeyRound, Loader2, Lock, ShieldCheck, UserRound, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Btn, Field, Segmented, TextInput } from '@/components/kit'
import type { Role } from '@/lib/types'
import { registerUser, verifyAdminPin } from '@/services/dataService'
import { PhotoPicker } from './photo-picker'

function AdminPinGate({ onUnlock }: { onUnlock: (pin: string) => void }) {
  const [pin, setPin] = useState('')
  const [checking, setChecking] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setChecking(true)
    const ok = await verifyAdminPin(pin)
    setChecking(false)
    if (ok) {
      toast.success('Clave verificada. Formulario desbloqueado.')
      onUnlock(pin)
    } else {
      toast.error('Clave maestra incorrecta.')
    }
  }

  return (
    <form onSubmit={onSubmit} className="animate-rise flex flex-col items-center gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-6 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-accent ring-1 ring-accent/30">
        <Lock className="size-6" aria-hidden />
      </span>
      <div>
        <h3 className="font-heading text-lg font-semibold">Verificación de seguridad</h3>
        <p className="mt-1 text-sm leading-relaxed text-pretty text-muted-foreground">
          El registro de administradores requiere la Clave / PIN Maestro de la central.
        </p>
      </div>
      <div className="w-full text-left">
        <Field label="Clave maestra" htmlFor="admin-pin" hint="Clave temporal de prueba: ADMIN2026">
          <TextInput id="admin-pin" type="password" autoComplete="off" required value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••••" className="text-center tracking-[0.3em]" />
        </Field>
      </div>
      <Btn type="submit" className="h-11 w-full" disabled={checking || !pin}>
        {checking ? <Loader2 className="animate-spin" /> : <KeyRound />} Verificar clave
      </Btn>
    </form>
  )
}

export function RegisterForm() {
  const [role, setRole] = useState<Role>('cliente')
  const [adminPin, setAdminPin] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', model: '', plate: '' })
  const [photo, setPhoto] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await registerUser({
        role,
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        photo,
        motorcycle: role === 'conductor' ? { model: form.model, plate: form.plate } : undefined,
        adminPin: adminPin ?? undefined,
      })
      toast.success(`Cuenta creada. ¡Bienvenido, ${user.name.split(' ')[0]}!`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const locked = role === 'admin' && !adminPin

  return (
    <div className="flex flex-col gap-5">
      <Segmented<Role>
        label="Tipo de cuenta"
        value={role}
        onChange={setRole}
        options={[
          { value: 'cliente', label: 'Cliente', icon: <UserRound /> },
          { value: 'conductor', label: 'Conductor', icon: <Bike /> },
          { value: 'admin', label: 'Admin', icon: <ShieldCheck /> },
        ]}
      />

      {locked ? (
        <AdminPinGate onUnlock={setAdminPin} />
      ) : (
        <form key={role} onSubmit={onSubmit} className="animate-rise flex flex-col gap-4">
          <PhotoPicker value={photo} onChange={setPhoto} />
          <Field label="Nombre completo" htmlFor="reg-name">
            <TextInput id="reg-name" autoComplete="name" required maxLength={80} value={form.name} onChange={set('name')} placeholder="Nombre y apellido" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Correo" htmlFor="reg-email">
              <TextInput id="reg-email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} placeholder="tu@correo.co" />
            </Field>
            <Field label="Teléfono" htmlFor="reg-phone">
              <TextInput id="reg-phone" type="tel" autoComplete="tel" required value={form.phone} onChange={set('phone')} placeholder="+57 300 000 0000" />
            </Field>
          </div>
          <Field label="Contraseña" htmlFor="reg-password" hint="Mínimo 6 caracteres">
            <TextInput id="reg-password" type="password" autoComplete="new-password" required minLength={6} value={form.password} onChange={set('password')} placeholder="••••••••" />
          </Field>

          {role === 'conductor' && (
            <fieldset className="grid gap-4 rounded-xl border border-accent/20 bg-accent/5 p-4 sm:grid-cols-2">
              <legend className="flex items-center gap-1.5 px-1 text-xs font-medium text-accent">
                <Bike className="size-3.5" aria-hidden /> Datos de la moto
              </legend>
              <Field label="Marca / modelo" htmlFor="reg-model">
                <TextInput id="reg-model" required value={form.model} onChange={set('model')} placeholder="Yamaha NMAX 155" />
              </Field>
              <Field label="Placa" htmlFor="reg-plate">
                <TextInput id="reg-plate" required maxLength={8} value={form.plate} onChange={set('plate')} placeholder="ABC 12D" className="uppercase" />
              </Field>
            </fieldset>
          )}

          {role === 'admin' && (
            <p className="flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-2 text-xs text-foreground">
              <ShieldCheck className="size-4 text-accent" aria-hidden /> Clave maestra verificada
            </p>
          )}

          <Btn type="submit" className="h-11" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" /> : <UserPlus />} Crear cuenta
          </Btn>
        </form>
      )}
    </div>
  )
}
