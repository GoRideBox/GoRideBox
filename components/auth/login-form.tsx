'use client'

import { Eye, EyeOff, Loader2, LogIn } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Btn, Field, TextInput } from '@/components/kit'
import { login, loginWithGoogle } from '@/services/dataService'

const DEMO = [
  { role: 'Cliente', email: 'cliente@goridebox.co', password: 'cliente123' },
  { role: 'Conductor', email: 'conductor@goridebox.co', password: 'conductor123' },
  { role: 'Admin', email: 'admin@goridebox.co', password: 'admin123' },
]

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  )
}

export function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(email, password)
      toast.success(`Bienvenido, ${user.name.split(' ')[0]}`)
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field label="Correo electrónico" htmlFor="login-email">
        <TextInput id="login-email" type="email" autoComplete="email" required placeholder="tu@correo.co" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Contraseña" htmlFor="login-password">
        <div className="relative">
          <TextInput id="login-password" type={show ? 'text' : 'password'} autoComplete="current-password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground" aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>

      <Btn type="submit" className="h-11" disabled={loading}>
        {loading ? <Loader2 className="animate-spin" /> : <LogIn />} Iniciar sesión
      </Btn>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> o <span className="h-px flex-1 bg-border" />
      </div>

      <Btn variant="outline" className="h-11" onClick={() => loginWithGoogle().catch((err) => toast.info((err as Error).message))}>
        <GoogleIcon /> Continuar con Google
      </Btn>

      <div className="rounded-xl border border-dashed border-accent/25 bg-accent/5 p-3">
        <p className="mb-2 text-xs font-medium text-accent">Cuentas de prueba</p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO.map((d) => (
            <button
              key={d.role}
              type="button"
              onClick={() => {
                setEmail(d.email)
                setPassword(d.password)
              }}
              className="rounded-lg border border-border bg-secondary/50 px-2 py-1.5 text-xs text-muted-foreground transition hover:border-accent/40 hover:text-foreground"
            >
              {d.role}
            </button>
          ))}
        </div>
      </div>
    </form>
  )
}
