export type Role = 'cliente' | 'conductor' | 'admin'

export type AccountStatus = 'activo' | 'suspendido'

export type DriverAvailability = 'disponible' | 'ocupado'

export interface Motorcycle {
  model: string
  plate: string
}

export interface User {
  id: string
  role: Role
  name: string
  email: string
  phone: string
  photo: string | null
  passwordHash: string
  accountStatus: AccountStatus
  createdAt: number
  motorcycle?: Motorcycle
  availability?: DriverAvailability
}

export type PublicUser = Omit<User, 'passwordHash'>

export type ServiceType = 'envio' | 'viaje'

export type Modality = 'punto' | 'espera' | 'idavuelta'

export type OrderStatus = 'pendiente' | 'aceptado' | 'en_camino' | 'completado' | 'cancelado'

export interface GeoPoint {
  label: string
  lat: number
  lng: number
  /** Label typed by the user; kept when the pin is moved on the map. */
  manual?: boolean
  /** Coordinates are only a guess; the user must place the pin before confirming. */
  needsPin?: boolean
}

export type DynamicReason = 'normal' | 'demanda' | 'hora_pico' | 'lluvia' | 'bloqueo'

export interface Order {
  id: string
  clientId: string
  driverId: string | null
  serviceType: ServiceType
  modality: Modality
  origin: GeoPoint
  destination: GeoPoint
  distanceKm: number
  baseFare: number
  dynamicMultiplier: number
  dynamicReason: DynamicReason
  total: number
  status: OrderStatus
  notes: string
  createdAt: number
  updatedAt: number
}

export interface PricingConfig {
  minFare: number
  minFareMaxKm: number
  midFare: number
  midFareMaxKm: number
  perKm: number
  waitSurcharge: number
  roundTripMultiplier: number
  demandMultiplier: number
  peakMultiplier: number
  rainMultiplier: number
  blockadeMultiplier: number
  manualBlockade: boolean
}

export interface NewOrderInput {
  serviceType: ServiceType
  modality: Modality
  origin: GeoPoint
  destination: GeoPoint
  distanceKm: number
  notes?: string
  isRaining: boolean
}

export interface RegisterInput {
  role: Role
  name: string
  email: string
  phone: string
  password: string
  photo: string | null
  motorcycle?: Motorcycle
  adminPin?: string
}
