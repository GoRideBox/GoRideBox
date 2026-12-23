'use client'

import { AdminPanel } from '@/components/admin/admin-panel'
import { AppShell } from '@/components/app-shell'
import { AuthScreen } from '@/components/auth/auth-screen'
import { ClientPanel } from '@/components/client/client-panel'
import { DriverPanel } from '@/components/driver/driver-panel'
import { BrandMark } from '@/components/kit'
import { useSession, useStore } from '@/hooks/use-store'

export function GoRideBoxApp() {
  const { ready } = useStore()
  const user = useSession()

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center" role="status" aria-label="Cargando GoRideBox">
        <BrandMark size={64} className="animate-pulse" />
      </div>
    )
  }

  if (!user) return <AuthScreen />

  return (
    <AppShell user={user}>
      {user.role === 'cliente' && <ClientPanel user={user} />}
      {user.role === 'conductor' && <DriverPanel user={user} />}
      {user.role === 'admin' && <AdminPanel user={user} />}
    </AppShell>
  )
}
