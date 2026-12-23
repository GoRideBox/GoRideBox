'use client'

import { Bike, Mail, Phone, Users } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Avatar, Card, CardTitle, Segmented } from '@/components/kit'
import { useUsersById } from '@/hooks/use-store'
import type { PublicUser } from '@/lib/types'
import { cn } from '@/lib/utils'
import { setAccountStatus } from '@/services/dataService'

type Filter = 'cliente' | 'conductor'

export function UsersDirectory({ me }: { me: PublicUser }) {
  const usersById = useUsersById()
  const [filter, setFilter] = useState<Filter>('conductor')
  const list = [...usersById.values()].filter((u) => u.role === filter)

  return (
    <Card>
      <CardTitle
        icon={<Users className="size-4" />}
        title="Directorio de usuarios"
        action={
          <div className="w-56">
            <Segmented<Filter> label="Tipo de usuario" value={filter} onChange={setFilter} options={[{ value: 'conductor', label: 'Conductores' }, { value: 'cliente', label: 'Clientes' }]} />
          </div>
        }
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((u) => {
          const active = u.accountStatus === 'activo'
          return (
            <li key={u.id} className={cn('flex flex-col gap-3 rounded-xl border bg-background/40 p-3.5', active ? 'border-border' : 'border-destructive/40 opacity-80')}>
              <div className="flex items-center gap-3">
                <Avatar name={u.name} photo={u.photo} size={48} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{u.name}</p>
                  {u.role === 'conductor' && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className={cn('size-1.5 rounded-full', u.availability === 'disponible' ? 'bg-accent' : 'bg-muted-foreground')} aria-hidden />
                      {u.availability === 'disponible' ? 'Disponible' : 'Ocupado'}
                    </p>
                  )}
                </div>
                <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', active ? 'bg-accent/15 text-accent' : 'bg-destructive/15 text-destructive')}>
                  {active ? 'Activa' : 'Suspendida'}
                </span>
              </div>
              <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                <a href={`mailto:${u.email}`} className="flex items-center gap-2 truncate hover:text-foreground"><Mail className="size-3.5 shrink-0" aria-hidden />{u.email}</a>
                <a href={`tel:${u.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 hover:text-foreground"><Phone className="size-3.5 shrink-0" aria-hidden />{u.phone}</a>
                {u.motorcycle && (
                  <p className="flex items-center gap-2"><Bike className="size-3.5 shrink-0" aria-hidden />{u.motorcycle.model} · <span className="font-mono text-foreground">{u.motorcycle.plate}</span></p>
                )}
              </div>
              {u.id !== me.id && (
                <button
                  type="button"
                  onClick={() =>
                    setAccountStatus(u.id, active ? 'suspendido' : 'activo')
                      .then(() => toast.success(active ? `${u.name} suspendido` : `${u.name} reactivado`))
                      .catch((e) => toast.error((e as Error).message))
                  }
                  className="self-start text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                >
                  {active ? 'Suspender cuenta' : 'Reactivar cuenta'}
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
