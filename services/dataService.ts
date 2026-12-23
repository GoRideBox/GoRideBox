/**
 * GoRideBox data service.
 *
 * Single source of truth for auth, users, orders and pricing. UI components must only
 * use the exported functions and `subscribe`/`getSnapshot` (via hooks/use-store).
 * Every function is async so the localStorage implementation can be swapped for
 * Firebase Auth + Cloud Firestore without touching the interface.
 *
 * DEMO ONLY: localStorage auth is not secure. Replace with Firebase Auth before production.
 */
import { DEFAULT_PRICING, quote } from '@/lib/pricing'
import type {
  DriverAvailability,
  NewOrderInput,
  Order,
  OrderStatus,
  PricingConfig,
  PublicUser,
  RegisterInput,
  User,
} from '@/lib/types'

const STORAGE_KEY = 'goridebox:v1'
const ADMIN_MASTER_PIN = 'ADMIN2026'

export interface StoreState {
  ready: boolean
  users: User[]
  orders: Order[]
  config: PricingConfig
  sessionUserId: string | null
}

function hash(value: string) {
  let h = 0x811c9dc5
  const salted = `grb::${value}`
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16)
}

const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`

function seed(): StoreState {
  const now = Date.now()
  const h = 3600_000
  const users: User[] = [
    { id: 'u_admin', role: 'admin', name: 'Laura Restrepo', email: 'admin@goridebox.co', phone: '+57 310 555 0101', photo: null, passwordHash: hash('admin123'), accountStatus: 'activo', createdAt: now - 90 * 24 * h },
    { id: 'u_cli1', role: 'cliente', name: 'Andrés Gómez', email: 'cliente@goridebox.co', phone: '+57 301 555 0202', photo: null, passwordHash: hash('cliente123'), accountStatus: 'activo', createdAt: now - 40 * 24 * h },
    { id: 'u_cli2', role: 'cliente', name: 'Valentina Ruiz', email: 'valentina@correo.co', phone: '+57 315 555 0303', photo: null, passwordHash: hash('cliente123'), accountStatus: 'activo', createdAt: now - 20 * 24 * h },
    { id: 'u_cli3', role: 'cliente', name: 'Camilo Torres', email: 'camilo@correo.co', phone: '+57 320 555 0404', photo: null, passwordHash: hash('cliente123'), accountStatus: 'suspendido', createdAt: now - 12 * 24 * h },
    { id: 'u_drv1', role: 'conductor', name: 'Jhon Martínez', email: 'conductor@goridebox.co', phone: '+57 312 555 0505', photo: null, passwordHash: hash('conductor123'), accountStatus: 'activo', createdAt: now - 60 * 24 * h, motorcycle: { model: 'Yamaha NMAX 155', plate: 'KTR 42F' }, availability: 'disponible' },
    { id: 'u_drv2', role: 'conductor', name: 'Diana Castro', email: 'diana@goridebox.co', phone: '+57 318 555 0606', photo: null, passwordHash: hash('conductor123'), accountStatus: 'activo', createdAt: now - 30 * 24 * h, motorcycle: { model: 'Honda CB 190R', plate: 'MPL 18G' }, availability: 'ocupado' },
    { id: 'u_drv3', role: 'conductor', name: 'Óscar Peña', email: 'oscar@goridebox.co', phone: '+57 304 555 0707', photo: null, passwordHash: hash('conductor123'), accountStatus: 'activo', createdAt: now - 15 * 24 * h, motorcycle: { model: 'Bajaj Pulsar NS 200', plate: 'BRX 77E' }, availability: 'disponible' },
  ]
  const mk = (o: Partial<Order> & Pick<Order, 'id' | 'clientId' | 'origin' | 'destination' | 'distanceKm' | 'total' | 'baseFare' | 'status'>): Order => ({
    driverId: null, serviceType: 'envio', modality: 'punto', dynamicMultiplier: 1, dynamicReason: 'normal', notes: '', createdAt: now - h, updatedAt: now - h, ...o,
  })
  const orders: Order[] = [
    mk({ id: 'o_1001', clientId: 'u_cli2', serviceType: 'envio', origin: { label: 'Parque de la 93', lat: 4.6767, lng: -74.0484 }, destination: { label: 'Centro Comercial Andino', lat: 4.6668, lng: -74.0527 }, distanceKm: 1.6, baseFare: 4000, total: 4000, status: 'pendiente', notes: 'Sobre con documentos', createdAt: now - 0.3 * h, updatedAt: now - 0.3 * h }),
    mk({ id: 'o_1002', clientId: 'u_cli1', serviceType: 'viaje', modality: 'idavuelta', origin: { label: 'Estación TM Calle 72', lat: 4.6575, lng: -74.0624 }, destination: { label: 'Universidad Nacional', lat: 4.6381, lng: -74.0841 }, distanceKm: 3.4, baseFare: 10800, total: 10800, status: 'pendiente', createdAt: now - 0.2 * h, updatedAt: now - 0.2 * h }),
    mk({ id: 'o_1003', clientId: 'u_cli2', driverId: 'u_drv2', serviceType: 'envio', modality: 'espera', origin: { label: 'Centro Comercial Gran Estación', lat: 4.6476, lng: -74.1015 }, destination: { label: 'Parque Simón Bolívar', lat: 4.6584, lng: -74.0939 }, distanceKm: 2.1, baseFare: 9000, dynamicMultiplier: 1.4, dynamicReason: 'hora_pico', total: 12600, status: 'en_camino', createdAt: now - 0.8 * h, updatedAt: now - 0.5 * h }),
    mk({ id: 'o_0998', clientId: 'u_cli1', driverId: 'u_drv1', serviceType: 'viaje', origin: { label: 'Parque Nacional', lat: 4.6237, lng: -74.0644 }, destination: { label: 'Centro Comercial Unicentro', lat: 4.7024, lng: -74.0417 }, distanceKm: 9.8, baseFare: 14700, total: 14700, status: 'completado', createdAt: now - 26 * h, updatedAt: now - 25.5 * h }),
    mk({ id: 'o_0997', clientId: 'u_cli1', driverId: 'u_drv3', serviceType: 'envio', origin: { label: 'Plaza de Bolívar', lat: 4.5981, lng: -74.0761 }, destination: { label: 'Estación TM Ricaurte', lat: 4.6127, lng: -74.0937 }, distanceKm: 2.9, baseFare: 6000, dynamicMultiplier: 1.5, dynamicReason: 'lluvia', total: 9000, status: 'completado', createdAt: now - 50 * h, updatedAt: now - 49.6 * h }),
  ]
  return { ready: true, users, orders, config: { ...DEFAULT_PRICING }, sessionUserId: null }
}

const SERVER_STATE: StoreState = { ready: false, users: [], orders: [], config: DEFAULT_PRICING, sessionUserId: null }

let state: StoreState = SERVER_STATE
const listeners = new Set<() => void>()

function load(): StoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Omit<StoreState, 'ready'>
      return { ...parsed, config: { ...DEFAULT_PRICING, ...parsed.config }, ready: true }
    }
  } catch {
    // fall through to seed on corrupted storage
  }
  const fresh = seed()
  persist(fresh)
  return fresh
}

function persist(next: StoreState) {
  const { ready: _ready, ...rest } = next
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rest))
}

function ensureLoaded() {
  if (!state.ready && typeof window !== 'undefined') {
    state = load()
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        state = load()
        listeners.forEach((l) => l())
      }
    })
  }
}

function commit(mutator: (draft: StoreState) => StoreState) {
  ensureLoaded()
  state = mutator(state)
  persist(state)
  listeners.forEach((l) => l())
}

export function subscribe(listener: () => void) {
  ensureLoaded()
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getSnapshot() {
  ensureLoaded()
  return state
}

export function getServerSnapshot() {
  return SERVER_STATE
}

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _hash, ...rest } = user
  return rest
}

function currentUser() {
  ensureLoaded()
  return state.users.find((u) => u.id === state.sessionUserId) ?? null
}

function requireRole(...roles: User['role'][]) {
  const user = currentUser()
  if (!user || !roles.includes(user.role)) throw new Error('No tienes permisos para esta acción.')
  if (user.accountStatus !== 'activo') throw new Error('Tu cuenta está suspendida.')
  return user
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* ---------------------------------- Auth --------------------------------- */

export async function login(email: string, password: string): Promise<PublicUser> {
  ensureLoaded()
  const user = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || user.passwordHash !== hash(password)) throw new Error('Correo o contraseña incorrectos.')
  if (user.accountStatus !== 'activo') throw new Error('Tu cuenta está suspendida. Contacta a la central.')
  commit((s) => ({ ...s, sessionUserId: user.id }))
  return toPublicUser(user)
}

export async function loginWithGoogle(): Promise<never> {
  throw new Error('El acceso con Google estará disponible al conectar Firebase Auth.')
}

export async function verifyAdminPin(pin: string): Promise<boolean> {
  return pin.trim() === ADMIN_MASTER_PIN
}

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  ensureLoaded()
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  const phone = input.phone.trim()
  if (name.length < 3 || name.length > 80) throw new Error('Ingresa tu nombre completo.')
  if (!EMAIL_RE.test(email)) throw new Error('Ingresa un correo válido.')
  if (phone.replace(/\D/g, '').length < 7) throw new Error('Ingresa un teléfono válido.')
  if (input.password.length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.')
  if (state.users.some((u) => u.email === email)) throw new Error('Ya existe una cuenta con este correo.')
  if (input.role === 'admin' && !(await verifyAdminPin(input.adminPin ?? ''))) throw new Error('Clave maestra inválida.')
  if (input.role === 'conductor' && (!input.motorcycle?.model.trim() || !input.motorcycle?.plate.trim())) {
    throw new Error('Ingresa la marca/modelo y la placa de tu moto.')
  }

  const user: User = {
    id: uid('u'),
    role: input.role,
    name,
    email,
    phone,
    photo: input.photo,
    passwordHash: hash(input.password),
    accountStatus: 'activo',
    createdAt: Date.now(),
    ...(input.role === 'conductor'
      ? {
          motorcycle: { model: input.motorcycle!.model.trim(), plate: input.motorcycle!.plate.trim().toUpperCase() },
          availability: 'disponible' as DriverAvailability,
        }
      : {}),
  }
  commit((s) => ({ ...s, users: [...s.users, user], sessionUserId: user.id }))
  return toPublicUser(user)
}

export async function logout() {
  commit((s) => ({ ...s, sessionUserId: null }))
}

/* --------------------------------- Users --------------------------------- */

export async function setDriverAvailability(availability: DriverAvailability) {
  const me = requireRole('conductor')
  commit((s) => ({ ...s, users: s.users.map((u) => (u.id === me.id ? { ...u, availability } : u)) }))
}

export async function setAccountStatus(userId: string, accountStatus: User['accountStatus']) {
  const me = requireRole('admin')
  if (userId === me.id) throw new Error('No puedes suspender tu propia cuenta.')
  commit((s) => ({ ...s, users: s.users.map((u) => (u.id === userId ? { ...u, accountStatus } : u)) }))
}

/* --------------------------------- Orders -------------------------------- */

function patchOrder(s: StoreState, id: string, patch: Partial<Order>): StoreState {
  return { ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch, updatedAt: Date.now() } : o)) }
}

function setAvailability(s: StoreState, driverId: string | null, availability: DriverAvailability): StoreState {
  if (!driverId) return s
  return { ...s, users: s.users.map((u) => (u.id === driverId ? { ...u, availability } : u)) }
}

const ACTIVE: OrderStatus[] = ['aceptado', 'en_camino']

function activeOrderFor(driverId: string) {
  return state.orders.find((o) => o.driverId === driverId && ACTIVE.includes(o.status)) ?? null
}

export async function createOrder(input: NewOrderInput): Promise<Order> {
  const me = requireRole('cliente')
  if (!Number.isFinite(input.distanceKm) || input.distanceKm <= 0 || input.distanceKm > 80) {
    throw new Error('La distancia de la ruta no es válida.')
  }
  if (state.orders.some((o) => o.clientId === me.id && ['pendiente', ...ACTIVE].includes(o.status))) {
    throw new Error('Ya tienes un servicio en curso.')
  }
  const q = quote(input.distanceKm, input.modality, state.config, {
    isRaining: input.isRaining,
    now: new Date(),
    orders: state.orders,
    users: state.users,
  })
  const order: Order = {
    id: uid('o'),
    clientId: me.id,
    driverId: null,
    serviceType: input.serviceType,
    modality: input.modality,
    origin: input.origin,
    destination: input.destination,
    distanceKm: Math.round(input.distanceKm * 10) / 10,
    baseFare: q.base,
    dynamicMultiplier: q.multiplier,
    dynamicReason: q.reason,
    total: q.total,
    status: 'pendiente',
    notes: (input.notes ?? '').slice(0, 240),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
  commit((s) => ({ ...s, orders: [order, ...s.orders] }))
  return order
}

export async function cancelOrder(orderId: string) {
  const me = requireRole('cliente')
  const order = state.orders.find((o) => o.id === orderId)
  if (!order || order.clientId !== me.id) throw new Error('Pedido no encontrado.')
  if (order.status !== 'pendiente') throw new Error('Solo puedes cancelar pedidos pendientes.')
  commit((s) => patchOrder(s, orderId, { status: 'cancelado' }))
}

export async function acceptOrder(orderId: string) {
  const me = requireRole('conductor')
  if (activeOrderFor(me.id)) throw new Error('Ya tienes un servicio activo. Finalízalo primero.')
  const order = state.orders.find((o) => o.id === orderId)
  if (!order || order.status !== 'pendiente' || order.driverId) throw new Error('Este servicio ya no está disponible.')
  commit((s) => setAvailability(patchOrder(s, orderId, { status: 'aceptado', driverId: me.id }), me.id, 'ocupado'))
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const me = requireRole('conductor', 'admin')
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) throw new Error('Pedido no encontrado.')
  if (me.role === 'conductor') {
    if (order.driverId !== me.id) throw new Error('Este servicio no te pertenece.')
    const allowed: Partial<Record<OrderStatus, OrderStatus>> = { aceptado: 'en_camino', en_camino: 'completado' }
    if (allowed[order.status] !== status) throw new Error('Cambio de estado no permitido.')
  }
  const finished = status === 'completado' || status === 'cancelado'
  commit((s) => {
    const next = patchOrder(s, orderId, { status, ...(status === 'pendiente' ? { driverId: null } : {}) })
    return finished || status === 'pendiente' ? setAvailability(next, order.driverId, 'disponible') : next
  })
}

export async function assignOrder(orderId: string, driverId: string) {
  requireRole('admin')
  const driver = state.users.find((u) => u.id === driverId && u.role === 'conductor')
  if (!driver || driver.accountStatus !== 'activo') throw new Error('Conductor no válido.')
  const busy = activeOrderFor(driverId)
  if (busy && busy.id !== orderId) throw new Error(`${driver.name} ya tiene un servicio activo.`)
  const order = state.orders.find((o) => o.id === orderId)
  if (!order || ['completado', 'cancelado'].includes(order.status)) throw new Error('Pedido no asignable.')
  commit((s) => {
    let next = setAvailability(s, order.driverId, 'disponible')
    next = patchOrder(next, orderId, { driverId, status: order.status === 'pendiente' ? 'aceptado' : order.status })
    return setAvailability(next, driverId, 'ocupado')
  })
}

export async function releaseOrder(orderId: string) {
  requireRole('admin')
  const order = state.orders.find((o) => o.id === orderId)
  if (!order?.driverId) throw new Error('El pedido no tiene conductor asignado.')
  commit((s) => setAvailability(patchOrder(s, orderId, { driverId: null, status: 'pendiente' }), order.driverId, 'disponible'))
}

export async function updateOrder(orderId: string, patch: Pick<Partial<Order>, 'total' | 'notes' | 'status'>) {
  requireRole('admin')
  const order = state.orders.find((o) => o.id === orderId)
  if (!order) throw new Error('Pedido no encontrado.')
  const safe: Partial<Order> = {}
  if (patch.total !== undefined) {
    if (!Number.isFinite(patch.total) || patch.total < 0 || patch.total > 1_000_000) throw new Error('Valor inválido.')
    safe.total = Math.round(patch.total)
  }
  if (patch.notes !== undefined) safe.notes = patch.notes.slice(0, 240)
  commit((s) => patchOrder(s, orderId, safe))
  if (patch.status && patch.status !== order.status) await updateOrderStatus(orderId, patch.status)
}

export async function deleteOrder(orderId: string) {
  requireRole('admin')
  const order = state.orders.find((o) => o.id === orderId)
  commit((s) => {
    const next = { ...s, orders: s.orders.filter((o) => o.id !== orderId) }
    return order && ACTIVE.includes(order.status) ? setAvailability(next, order.driverId, 'disponible') : next
  })
}

/* -------------------------------- Pricing -------------------------------- */

export async function getPricingConfig(): Promise<PricingConfig> {
  ensureLoaded()
  return state.config
}

export async function updatePricingConfig(patch: Partial<PricingConfig>) {
  requireRole('admin')
  for (const [k, v] of Object.entries(patch)) {
    if (k === 'manualBlockade') continue
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) throw new Error('Valores de tarifa inválidos.')
  }
  const allowed: (keyof PricingConfig)[] = ['minFare', 'midFare', 'perKm', 'waitSurcharge', 'roundTripMultiplier', 'manualBlockade', 'minFareMaxKm', 'midFareMaxKm']
  const safe = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k as keyof PricingConfig)))
  commit((s) => ({ ...s, config: { ...s.config, ...safe } }))
}

export async function resetDemoData() {
  commit(() => ({ ...seed() }))
}
