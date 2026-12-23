import type { GeoPoint } from './types'

export const CITY_CENTER: [number, number] = [4.6533, -74.0836]

export interface KnownPlace extends GeoPoint {
  category: 'Iglesia' | 'Estación' | 'Parque' | 'Centro comercial' | 'Hito'
}

export const KNOWN_PLACES: KnownPlace[] = [
  { label: 'Catedral Primada de Colombia', category: 'Iglesia', lat: 4.5978, lng: -74.0754 },
  { label: 'Santuario de Monserrate', category: 'Iglesia', lat: 4.6058, lng: -74.0557 },
  { label: 'Iglesia de Lourdes (Chapinero)', category: 'Iglesia', lat: 4.6366, lng: -74.0646 },
  { label: 'Iglesia del Voto Nacional', category: 'Iglesia', lat: 4.6022, lng: -74.0871 },
  { label: 'Estación TM Portal Norte', category: 'Estación', lat: 4.7547, lng: -74.0466 },
  { label: 'Estación TM Calle 72', category: 'Estación', lat: 4.6575, lng: -74.0624 },
  { label: 'Estación TM Ricaurte', category: 'Estación', lat: 4.6127, lng: -74.0937 },
  { label: 'Terminal de Transporte Salitre', category: 'Estación', lat: 4.6566, lng: -74.1153 },
  { label: 'Parque Simón Bolívar', category: 'Parque', lat: 4.6584, lng: -74.0939 },
  { label: 'Parque de la 93', category: 'Parque', lat: 4.6767, lng: -74.0484 },
  { label: 'Parque Nacional', category: 'Parque', lat: 4.6237, lng: -74.0644 },
  { label: 'Parque El Virrey', category: 'Parque', lat: 4.6727, lng: -74.0553 },
  { label: 'Centro Comercial Andino', category: 'Centro comercial', lat: 4.6668, lng: -74.0527 },
  { label: 'Centro Comercial Unicentro', category: 'Centro comercial', lat: 4.7024, lng: -74.0417 },
  { label: 'Centro Comercial Gran Estación', category: 'Centro comercial', lat: 4.6476, lng: -74.1015 },
  { label: 'Centro Comercial Titán Plaza', category: 'Centro comercial', lat: 4.6948, lng: -74.0862 },
  { label: 'Plaza de Bolívar', category: 'Hito', lat: 4.5981, lng: -74.0761 },
  { label: 'Universidad Nacional', category: 'Hito', lat: 4.6381, lng: -74.0841 },
]

export function haversineKm(a: GeoPoint, b: GeoPoint) {
  const R = 6371
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLng = ((b.lng - a.lng) * Math.PI) / 180
  const lat1 = (a.lat * Math.PI) / 180
  const lat2 = (b.lat * Math.PI) / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function wazeUrl(point: GeoPoint) {
  return `https://waze.com/ul?ll=${point.lat},${point.lng}&navigate=yes`
}

export interface RouteResult {
  km: number
  path: [number, number][]
  source: 'osrm' | 'estimado'
}

export async function fetchRoute(a: GeoPoint, b: GeoPoint): Promise<RouteResult> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`
    const res = await fetch(url)
    if (!res.ok) throw new Error('route')
    const data = await res.json()
    const route = data.routes?.[0]
    if (!route) throw new Error('route')
    return {
      km: Math.round((route.distance / 1000) * 10) / 10,
      path: route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng]),
      source: 'osrm',
    }
  } catch {
    const km = Math.round(haversineKm(a, b) * 1.3 * 10) / 10
    return { km, path: [[a.lat, a.lng], [b.lat, b.lng]], source: 'estimado' }
  }
}

const STREET_TYPES: [RegExp, string][] = [
  [/^av(?:enida)?\.?\s*(?:carrera|cra|kra|kr|cr)\.?/i, 'Avenida Carrera'],
  [/^av(?:enida)?\.?\s*(?:calle|cll|cl)\.?/i, 'Avenida Calle'],
  [/^ak\.?/i, 'Avenida Carrera'],
  [/^ac\.?/i, 'Avenida Calle'],
  [/^(?:carrera|carrea|cra|kra|kr|cr|carr)\.?/i, 'Carrera'],
  [/^(?:calle|clle|cll|cl)\.?/i, 'Calle'],
  [/^(?:diagonal|diag|dg)\.?/i, 'Diagonal'],
  [/^(?:transversal|transv|tv|tr)\.?/i, 'Transversal'],
  [/^(?:avenida|av)\.?/i, 'Avenida'],
]

export interface ColombianAddress {
  type: string
  via: string
  cruce?: string
  placa?: string
  zone?: 'Sur' | 'Este'
}

const CITY_SUFFIX = /,?\s*bogot[aá](?:\s*d\.?\s*c\.?)?(?:\s*,?\s*colombia)?\s*$/i

/** Parses addresses like "Cra 82A # 41F - 32 sur" into their parts. Returns null for non-placa queries. */
export function parseColombianAddress(raw: string): ColombianAddress | null {
  let s = raw.trim().replace(/\s+/g, ' ').replace(CITY_SUFFIX, '')
  const zone = /\bsur\b/i.test(s) ? 'Sur' : /\beste\b/i.test(s) ? 'Este' : undefined
  s = s.replace(/\b(?:sur|este)\b/gi, ' ')

  const match = STREET_TYPES.find(([re]) => re.test(s) && /^[\s\d#.]/.test(s.replace(re, '') || ' '))
  if (!match) return null
  const rest = s
    .replace(match[0], ' ')
    .replace(/\bn(?:o|°|º|ro|um(?:ero)?)\.?(?=\s|\d)/gi, ' ')
    .replace(/[#\-–—,.]/g, ' ')
    .replace(/(\d)([a-z])/gi, '$1 $2')

  const groups: string[] = []
  for (const tok of rest.split(/\s+/).filter(Boolean)) {
    if (/^\d+$/.test(tok)) groups.push(tok)
    else if (/^([a-z]|bis)$/i.test(tok) && groups.length) {
      const last = groups.length - 1
      groups[last] += tok.toLowerCase() === 'bis' ? ' Bis' : tok.toUpperCase()
    }
  }
  if (!groups[0]) return null
  return { type: match[1], via: groups[0], cruce: groups[1], placa: groups[2], zone }
}

export function formatColombianAddress(a: ColombianAddress) {
  let out = `${a.type} ${a.via}`
  if (a.cruce) out += ` # ${a.cruce}`
  if (a.placa) out += ` - ${a.placa}`
  if (a.zone) out += ` ${a.zone}`
  return out
}

export type MatchLevel = 'exacta' | 'cruce' | 'via' | 'libre'

interface SearchAttempt {
  level: MatchLevel
  q: string
}

const CITY = 'Bogotá, Colombia'

export function buildAddressQueries(raw: string): SearchAttempt[] {
  const a = parseColombianAddress(raw)
  if (!a) return [{ level: 'libre', q: `${raw.trim().replace(CITY_SUFFIX, '')}, ${CITY}` }]
  const zone = a.zone ? ` ${a.zone}` : ''
  const attempts: SearchAttempt[] = []
  if (a.cruce && a.placa) {
    attempts.push({ level: 'exacta', q: `${a.type} ${a.via} # ${a.cruce} - ${a.placa}${zone}, ${CITY}` })
    attempts.push({ level: 'cruce', q: `${a.type} ${a.via} ${a.cruce}${zone}, ${CITY}` })
  } else if (a.cruce) {
    attempts.push({ level: 'cruce', q: `${a.type} ${a.via} ${a.cruce}${zone}, ${CITY}` })
  }
  attempts.push({ level: 'via', q: `${a.type} ${a.via}${zone}, ${CITY}` })
  if (a.zone) {
    attempts.push({ level: 'via', q: `${a.type} ${a.via}, ${CITY}` })
  }
  return attempts
}

export interface AddressSearchResult {
  results: GeoPoint[]
  level: MatchLevel | null
  formatted: string
  zoneMismatch?: boolean
}

export interface AutocompleteOption {
  placeId: string
  mainText: string
  secondaryText: string
  label: string
}

const BOGOTA_VIEWBOX = '-74.25,4.84,-73.98,4.45'
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function nominatim(q: string): Promise<GeoPoint[]> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=co&bounded=1&viewbox=${BOGOTA_VIEWBOX}&q=${encodeURIComponent(q)}`
    const res = await fetch(url, { headers: { 'Accept-Language': 'es' } })
    if (!res.ok) return []
    const data: { display_name: string; lat: string; lon: string }[] = await res.json()
    return data.map((d) => ({
      label: d.display_name.split(',').slice(0, 3).join(','),
      lat: Number(d.lat),
      lng: Number(d.lon),
    }))
  } catch {
    return []
  }
}

export async function fetchAutocomplete(query: string): Promise<AutocompleteOption[]> {
  const q = query.trim()
  if (q.length < 3) return []

  try {
    const res = await fetch(`/api/geocode?mode=autocomplete&q=${encodeURIComponent(q)}`)
    if (!res.ok) return []
    const data = (await res.json()) as { suggestions?: AutocompleteOption[] }
    return data.suggestions ?? []
  } catch {
    return []
  }
}

export async function resolvePlaceId(placeId: string): Promise<GeoPoint | null> {
  if (!placeId) return null

  try {
    const res = await fetch(`/api/geocode?mode=details&placeId=${encodeURIComponent(placeId)}`)
    if (!res.ok) return null
    const data = (await res.json()) as { place?: { label: string; lat: number; lng: number } | null }
    if (!data.place) return null
    return {
      label: data.place.label,
      lat: data.place.lat,
      lng: data.place.lng,
    }
  } catch {
    return null
  }
}

/** Tries Google (/api/geocode) first, then falls back to Nominatim attempts. */
export async function searchAddress(query: string): Promise<AddressSearchResult> {
  const parsed = parseColombianAddress(query)
  const formatted = parsed ? formatColombianAddress(parsed) : query.trim()
  const attempts = buildAddressQueries(query)
  const primaryQuery = attempts[0]?.q ?? `${query.trim()}, ${CITY}`

  try {
    const res = await fetch(`/api/geocode?mode=search&q=${encodeURIComponent(primaryQuery)}`)
    if (res.ok) {
      const data = (await res.json()) as { results?: GeoPoint[]; zoneMismatch?: boolean }
      if (data.results && data.results.length > 0) {
        return {
          results: data.results,
          level: attempts[0]?.level ?? 'libre',
          formatted,
          zoneMismatch: data.zoneMismatch,
        }
      }
    }
  } catch {
    // Continúa al respaldo con Nominatim
  }

  for (const [i, attempt] of attempts.entries()) {
    if (i > 0) await wait(1100)
    const results = await nominatim(attempt.q)
    if (results.length) return { results, level: attempt.level, formatted }
  }
  return { results: [], level: null, formatted }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(`/api/geocode?mode=reverse&lat=${lat}&lng=${lng}`)
    if (res.ok) {
      const data = (await res.json()) as { label?: string | null }
      if (data.label) return data.label
    }
  } catch {
    // Continúa al respaldo con Nominatim
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&zoom=18&lat=${lat}&lon=${lng}`
    const res = await fetch(url, { headers: { 'Accept-Language': 'es' } })
    if (!res.ok) return null
    const data: { display_name?: string; address?: Record<string, string> } = await res.json()
    const road = data.address?.road
    if (road) return [road, data.address?.house_number, data.address?.suburb ?? data.address?.neighbourhood].filter(Boolean).join(', ')
    return data.display_name?.split(',').slice(0, 2).join(',') ?? null
  } catch {
    return null
  }
}

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99])

export async function fetchIsRaining([lat, lng]: [number, number]): Promise<boolean> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=precipitation,weather_code`
  const res = await fetch(url)
  if (!res.ok) return false
  const data = await res.json()
  const precipitation = Number(data.current?.precipitation ?? 0)
  const code = Number(data.current?.weather_code ?? 0)
  return precipitation > 0 || RAIN_CODES.has(code)
}