const BOGOTA_BIAS = {
  lat: 4.6533,
  lng: -74.0836,
  radiusMeters: 28000,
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

async function searchWithGeocode(query: string, apiKey: string) {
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
      label: r.formatted_address ?? query,
      lat: r.geometry?.location?.lat,
      lng: r.geometry?.location?.lng,
    }))
    .filter(
      (r): r is { label: string; lat: number; lng: number } =>
        typeof r.lat === 'number' && typeof r.lng === 'number',
    )
    .slice(0, 5)
}

async function searchWithPlaces(query: string, apiKey: string) {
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
      label: p.formattedAddress || p.displayName?.text || query,
      lat: p.location.latitude!,
      lng: p.location.longitude!,
    }))
}

export async function GET(req: Request) {
  const urlObj = new URL(req.url)
  const mode = urlObj.searchParams.get('mode') ?? 'search'
  const q = urlObj.searchParams.get('q')?.trim()
  const lat = urlObj.searchParams.get('lat')
  const lng = urlObj.searchParams.get('lng')
  const apiKey = process.env.GOOGLE_MAPS_API_KEY

  if (!apiKey) {
    return Response.json({ error: 'missing_key', results: [] }, { status: 503 })
  }

  try {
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

      const data = (await res.json()) as { results?: GeocodeResultItem[] }
      const label = data.results?.[0]?.formatted_address ?? null
      return Response.json({ label, source: 'google-geocode' })
    }

    if (!q) {
      return Response.json({ results: [] })
    }

    const query = /bogot[aá]|colombia/i.test(q) ? q : `${q}, Bogotá, Colombia`
    const isPlaca =
      /(#|no\.?|n°|calle|cll?|carrera|cra?|kr|diagonal|dg|transversal|tv|av)/i.test(q) &&
      /\d/.test(q)

    if (isPlaca) {
      const geoResults = await searchWithGeocode(query, apiKey)
      if (geoResults.length > 0) {
        return Response.json({ results: geoResults, source: 'google-geocode' })
      }
      const placeResults = await searchWithPlaces(query, apiKey)
      return Response.json({ results: placeResults, source: 'google-places' })
    }

    const placeResults = await searchWithPlaces(query, apiKey)
    if (placeResults.length > 0) {
      return Response.json({ results: placeResults, source: 'google-places' })
    }
    const geoResults = await searchWithGeocode(query, apiKey)
    return Response.json({ results: geoResults, source: 'google-geocode' })
  } catch {
    return Response.json({ error: 'geocode_failed', results: [] }, { status: 502 })
  }
}