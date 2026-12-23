'use client'

import { LogOut } from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar, BrandMark } from '@/components/kit'
import type { PublicUser } from '@/lib/types'
import { logout } from '@/services/dataService'

const ROLE_LABEL = { cliente: 'Panel Cliente', conductor: 'Panel Conductor', admin: 'Panel Administrador' }

export function AppShell({ user, children }: { user: PublicUser; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh">
      <div className="road-grid pointer-events-none absolute inset-x-0 top-0 h-80" aria-hidden />
      <header className="sticky top-0 z-[1000] border-b border-border bg-background/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size={38} />
            <div className="min-w-0 leading-tight">
              <p className="font-heading text-base font-bold">
                <span className="text-primary">Go</span>RideBox
              </p>
              <p className="truncate text-[11px] tracking-wide text-accent uppercase">{ROLE_LABEL[user.role]}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
            <Avatar name={user.name} photo={user.photo} size={36} />
            <button
              type="button"
              onClick={() => logout()}
              className="flex size-9 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              aria-label="Cerrar sesión"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </header>
      <main className="relative mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  )
}
