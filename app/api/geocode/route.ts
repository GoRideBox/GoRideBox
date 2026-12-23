const BOGOTA_BIAS = {
  lat: 4.6533,
  lng: -74.0836,
  radiusMeters: 28000,
}

type GeoCandidate = {
  label: string
  lat: number
  lng: number
  placeId?: string
}

type AutocompleteSuggestion = {
  placePrediction?: {
    placeId?: string
    text?: { text?: string }
    structuredFormat?: {
      mainText?: { text?: string }
      secondaryText?: { text?: string }
    }
  }
}

type PlaceDetailsResponse = {
  displayName?: { text?: string }
  formattedAddress?: string
  location?: { latitude?: number; longitude?: number }
}

type PlaceItem = {
  displayName?: { text?: string }
  formattedAddress?: string
  location?: { latitude?: number; longitude?: number }
}

type GeocodeResultItem = {
  formatted_address?: string
  geometry?: { location?: { lat?: number; lng?: number } }
}

type NominatimItem = {
  display_name?: string
  lat?: string
  lon?: string
}

function cleanBogotaLabel(raw: string): string {
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)

  const out: string[] = []
  let seenBogota = false
  let seenColombia = false

  for (const part of parts) {
    const norm = part
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()

    if (norm.startsWith('bogota')) {
      if (seenBogota) continue
      seenBogota = true
      out.push('Bogotá, D.C.')
      continue
    }
    if (norm === 'colombia') {
      if (seenColombia) continue
      seenColombia = true
      out.push('Colombia')
      continue
    }
    if (!out.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      out.push(part)
    }
  }

  return out.join(', ')
}

function normalizeZoneText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function getRequestedZones(q: string): Array<'sur' | 'este'> {
  const n = normalizeZoneText(q)
  const zones: Array<'sur' | 'este'> = []
  if (/\bsur\b/.test(n)) zones.push('sur')
  if (/\beste\b/.test(n)) zones.push('este')
  return zones
}

function rankByZone(results: GeoCandidate[], zones: Array<'sur' | 'este'>): {
  ranked: GeoCandidate[]
  zoneMatched: boolean
} {
  if (zones.length === 0) return { ranked: results, zoneMatched: true }

  const matched: GeoCandidate[] = []
  const others: GeoCandidate[] = []

  for (const item of results) {
    const n = normalizeZoneText(item.label)
    const ok = zones.every((z) => new RegExp(`\\b${z}\\b`).test(n))
    if (ok) matched.push(item)
    else others.push(item)
  }

  return {
    ranked: [...matched, ...others].slice(0, 6),
    zoneMatched: matched.length > 0,
  }
}

async function searchAutocomplete(query: string, apiKey: string) {
  const res = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
    },
    body: JSON.stringify({
      input: query,
      languageCode: 'es',
      includedRegionCodes: ['CO'],
      locationBias: {
        circle: {
          center: { latitude: BOGOTA_BIAS.lat, longitude: BOGOTA_BIAS.lng },
          radius: BOGOTA_BIAS.radiusMeters,
        },
      },
    }),
  })

  if (!res.ok) return []

  const data = (await res.json()) as { suggestions?: AutocompleteSuggestion[] }
  return (data.suggestions ?? [])
    .map((s) => s.placePrediction)
    .filter((p): p is NonNullable<AutocompleteSuggestion['placePrediction']> => Boolean(p?.placeId))
    .map((p) => {
      const mainText = p.structuredFormat?.mainText?.text ?? p.text?.text ?? query
      const secondaryText = p.structuredFormat?.secondaryText?.text ?? 'Bogotá, D.C.'
      return {
        placeId: p.placeId!,
        mainText: cleanBogotaLabel(mainText),
        secondaryText: cleanBogotaLabel(secondaryText),
        label: cleanBogotaLabel(`${mainText}, ${secondaryText}`),
      }
    })
    .slice(0, 6)
}

async function resolvePlaceDetails(placeId: string, apiKey: string): Promise<GeoCandidate | null> {
  const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`)
  url.searchParams.set('languageCode', 'es')

  const res = await fetch(url.toString(), {
    cache: 'no-store',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'displayName,formattedAddress,location',
    },
  })
  if (!res.ok) return null

  const data = (await res.json()) as PlaceDetailsResponse
  if (typeof data.location?.latitude !== 'number' || typeof data.location?.longitude !== 'number') {
    return null
  }

  return {
    placeId,
    label: cleanBogotaLabel(data.formattedAddress || data.displayName?.text || 'Bogotá, D.C.'),
    lat: data.location.latitude,
    lng: data.location.longitude,
  }
}

async function searchWithGeocode(query: string, apiKey: string): Promise<GeoCandidate[]> {
  const geoUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json')
  geoUrl.searchParams.set('address', query)
  geoUrl.searchParams.set('language', 'es')
  geoUrl.searchParams.set('region', 'co')
  geoUrl.searchParams.set('components', 'country:CO|locality:Bogotá')
  geoUrl.searchParams.set('key', apiKey)

  const geoRes = await fetch(geoUrl.toString(), { cache: 'no-store' })
  if (!geoRes.ok) return []

  const geoData = (await geoRes.json()) as { results?: GeocodeResultItem[] }
  return (geoData.results ?? [])
    .map((r) => ({
      label: cleanBogotaLabel(r.formatted_address ?? query),
      lat: r.geometry?.location?.lat,
      lng: r.geometry?.location?.lng,
    }))
    .filter(
      (r): r is GeoCandidate =>
        typeof r.lat === 'number' && typeof r.lng === 'number',
    )
    .slice(0, 5)
}

async function searchWithNominatim(query: string): Promise<GeoCandidate[]> {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.searchParams.set('q', query)
  url.searchParams.set('format', 'json')
  url.searchParams.set('limit', '5')
  url.searchParams.set('countrycodes', 'co')
  url.searchParams.set('viewbox', '-74.25,4.45,-73.98,4.85')
  url.searchParams.set('bounded', '1')

  const res = await fetch(url.toString(), {
    cache: 'no-store',
    headers: { 'User-Agent': 'GoRideBox/1.0 (contact@goridebox.co)' },
  })
  if (!res.ok) return []

  const items = (await res.json()) as NominatimItem[]
  return items
    .map((it) => ({
      label: cleanBogotaLabel(it.display_name ?? query),
      lat: it.lat ? Number(it.lat) : NaN,
      lng: it.lon ? Number(it.lon) : NaN,
    }))
    .filter((it) => Number.isFinite(it.lat) && Number.isFinite(it.lng))
    .slice(0, 5)
}

async function searchWithPlaces(query: string, apiKey: string): Promise<GeoCandidate[]> {
  const placesRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location',
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: 'es',
      regionCode: 'CO',
      maxResultCount: 5,
      locationBias: {
        circle: {
          center: { latitude: BOGOTA_BIAS.lat, longitude: BOGOTA_BIAS.lng },
          radius: BOGOTA_BIAS.radiusMeters,
        },
      },
    }),
  })

  if (!placesRes.ok) return []

  const placesData = (await placesRes.json()) as { places?: PlaceItem[] }
  return (placesData.places ?? [])
    .filter(
      (p): p is Required<Pick<PlaceItem, 'location'>> & PlaceItem =>
        typeof p.location?.latitude === 'number' && typeof p.location?.longitude === 'number',
    )
    .map((p) => ({
      label: cleanBogotaLabel(p.formattedAddress || p.displayName?.text || query),
      lat: p.location.latitude!,
      lng: p.location.longitude!,
    }))
}

export async function GET(req: Request) {
  const urlObj = new URL(req.url)
  const mode = urlObj.searchParams.get('mode') ?? 'search'
  const q = urlObj.searchParams.get('q')?.trim()
  const placeId = urlObj.searchParams.get('placeId')?.trim()
  const lat = urlObj.searchParams.get('lat')
  const lng = urlObj.searchParams.get('lng')
  const apiKey = process.env.GOOGLE_MAPS_API_KEY

  if (!apiKey) {
    return Response.json({ error: 'missing_key', results: [] }, { status: 503 })
  }

  try {
    if (mode === 'autocomplete') {
      if (!q || q.length < 3) {
        return Response.json({ suggestions: [], source: 'google-autocomplete' })
      }
      const query = /bogot[aá]|colombia/i.test(q) ? q : `${q}, Bogotá`
      const suggestions = await searchAutocomplete(query, apiKey)
      return Response.json({ suggestions, source: 'google-autocomplete' })
    }

    if (mode === 'details') {
      if (!placeId) {
        return Response.json({ error: 'missing_place_id', place: null }, { status: 400 })
      }
      const place = await resolvePlaceDetails(placeId, apiKey)
      return Response.json({ place, source: 'google-place-details' })
    }

    if (mode === 'reverse') {
      if (!lat || !lng) {
        return Response.json({ error: 'missing_coords', label: null }, { status: 400 })
      }

      const url = new URL('https://maps.googleapis.com/maps/api/geocode/json')
      url.searchParams.set('latlng', `${lat},${lng}`)
      url.searchParams.set('language', 'es')
      url.searchParams.set('region', 'co')
      url.searchParams.set('key', apiKey)

      const res = await fetch(url.toString(), { cache: 'no-store' })
      if (!res.ok) {
        return Response.json({ error: 'reverse_failed', label: null }, { status: 502 })
      }

      const data = (await res.json()) as { status?: string; results?: GeocodeResultItem[] }
      const rawLabel = data.results?.[0]?.formatted_address ?? null
      const label = rawLabel ? cleanBogotaLabel(rawLabel) : null
      return Response.json({ label, status: data.status ?? null, source: 'google-geocode' })
    }

    if (!q) {
      return Response.json({ results: [] })
    }

    const baseQuery = /bogot[aá]|colombia/i.test(q) ? q : `${q}, Bogotá, Colombia`
    const query = cleanBogotaLabel(baseQuery)
    const zones = getRequestedZones(q)
    const isPlaca =
      /(#|no\.?|n°|calle|cll?|carrera|cra?|kr|diagonal|dg|transversal|tv|av)/i.test(q) &&
      /\d/.test(q)

    if (isPlaca) {
      let geoResults = await searchWithGeocode(query, apiKey)
      let { ranked, zoneMatched } = rankByZone(geoResults, zones)

      if (zones.length > 0 && !zoneMatched) {
        const compact = cleanBogotaLabel(
          `${q.replace(/#/g, ' ').replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim()}, Bogotá, Colombia`,
        )
        const retryGeo = await searchWithGeocode(compact, apiKey)
        geoResults = [...retryGeo, ...geoResults]
        ;({ ranked, zoneMatched } = rankByZone(geoResults, zones))

        if (!zoneMatched) {
          const osmResults = await searchWithNominatim(compact)
          const osmRanked = rankByZone(osmResults, zones)
          if (osmRanked.zoneMatched && osmRanked.ranked.length > 0) {
            return Response.json({
              results: osmRanked.ranked,
              source: 'osm-nominatim',
              zoneMismatch: false,
            })
          }
        }
      }

      if (ranked.length > 0) {
        return Response.json({
          results: ranked,
          source: 'google-geocode',
          zoneMismatch: zones.length > 0 && !zoneMatched,
        })
      }

      const placeResults = await searchWithPlaces(query, apiKey)
      const placeRanked = rankByZone(placeResults, zones)
      return Response.json({
        results: placeRanked.ranked,
        source: 'google-places',
        zoneMismatch: zones.length > 0 && !placeRanked.zoneMatched,
      })
    }

    const placeResults = await searchWithPlaces(query, apiKey)
    if (placeResults.length > 0) {
      const placeRanked = rankByZone(placeResults, zones)
      return Response.json({
        results: placeRanked.ranked,
        source: 'google-places',
        zoneMismatch: zones.length > 0 && !placeRanked.zoneMatched,
      })
    }

    const geoResults = await searchWithGeocode(query, apiKey)
    const geoRanked = rankByZone(geoResults, zones)
    return Response.json({
      results: geoRanked.ranked,
      source: 'google-geocode',
      zoneMismatch: zones.length > 0 && !geoRanked.zoneMatched,
    })
  } catch {
    return Response.json({ error: 'geocode_failed', results: [] }, { status: 502 })
  }
}