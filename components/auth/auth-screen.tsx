'use client'

import Image from 'next/image'
import { Bike, Package, Wallet } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { LoginForm } from './login-form'
import { RegisterForm } from './register-form'

type Tab = 'login' | 'register'

export function AuthScreen() {
  const [tab, setTab] = useState<Tab>('login')

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="road-grid pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto grid min-h-dvh max-w-6xl items-center gap-8 px-4 py-8 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <section className="animate-rise flex flex-col items-center gap-6 lg:items-start">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl bg-brand-tile shadow-[0_30px_80px_-30px] shadow-primary ring-1 ring-accent/30 lg:max-w-md">
            <Image
              src="/images/logo-eslogan.jpeg"
              alt="GoRideBox — Tu envío y tu viaje, en el mismo lugar."
              width={1024}
              height={1024}
              priority
              className="aspect-[5/4] w-full object-cover object-[50%_55%]"
            />
          </div>
          <ul className="hidden w-full max-w-md gap-3 lg:grid">
            {[
              { icon: Package, title: 'Envíos y paquetería pequeña', text: 'Documentos, compras y encargos en la ciudad.' },
              { icon: Bike, title: 'Viajes 100% en moto', text: 'Esquiva el tráfico con conductores verificados.' },
              { icon: Wallet, title: 'Pago en efectivo, tarifa clara', text: 'Ves el valor final antes de confirmar.' },
            ].map(({ icon: Icon, title, text }) => (
              <li key={title} className="glass flex items-start gap-3 rounded-2xl p-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-accent">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-medium">{title}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass animate-rise w-full rounded-3xl p-5 [animation-delay:120ms] md:p-7">
          <h1 className="text-2xl font-semibold text-balance">{tab === 'login' ? 'Bienvenido de nuevo' : 'Crea tu cuenta'}</h1>
          <p className="mt-1 mb-5 text-sm leading-relaxed text-muted-foreground">
            {tab === 'login' ? 'Ingresa para pedir, conducir o administrar.' : 'Elige cómo quieres usar GoRideBox.'}
          </p>

          <div role="tablist" aria-label="Acceso" className="mb-6 grid grid-cols-2 rounded-xl border border-border bg-background/60 p-1">
            {(['login', 'register'] as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn(
                  'h-9 rounded-lg text-sm font-medium transition',
                  tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t === 'login' ? 'Iniciar sesión' : 'Registrarse'}
              </button>
            ))}
          </div>

          <div role="tabpanel">{tab === 'login' ? <LoginForm /> : <RegisterForm />}</div>
        </section>
      </div>
    </main>
  )
}
