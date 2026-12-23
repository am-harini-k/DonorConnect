const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org'

/**
 * Format a Nominatim address object into a concise readable area label.
 */
function formatDisplayArea(item) {
  const addr = item?.address || {}
  const primary =
    addr.suburb ||
    addr.neighbourhood ||
    addr.quarter ||
    addr.road ||
    addr.village ||
    addr.town ||
    addr.city_district ||
    addr.city ||
    ''
  const city = addr.city || addr.town || addr.state_district || addr.county || ''
  const state = addr.state || ''

  const parts = [primary, city && city !== primary ? city : '', !primary && state ? state : '']
    .map((p) => String(p || '').trim())
    .filter(Boolean)

  if (parts.length > 0) {
    return parts.join(', ')
  }
  return item?.display_name
    ? item.display_name.split(',').slice(0, 3).map((s) => s.trim()).join(', ')
    : ''
}

/**
 * Reverse Geocoding: convert (latitude, longitude) -> readable address label.
 */
export async function reverseGeocode(latitude, longitude, signal) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(latitude),
    lon: String(longitude),
    zoom: '16',
    addressdetails: '1',
  })

  const response = await fetch(`${NOMINATIM_BASE}/reverse?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error('Could not look up address for these coordinates.')
  }

  const data = await response.json()
  return {
    label: formatDisplayArea(data),
    fullAddress: data.display_name || '',
    latitude: Number(Number(latitude).toFixed(6)),
    longitude: Number(Number(longitude).toFixed(6)),
  }
}

/**
 * Forward Geocoding (Address Autocomplete): search typed area -> suggestions with lat/lon.
 */
export async function searchLocations(query, signal) {
  const trimmed = String(query || '').trim()
  if (trimmed.length < 3) return []

  const params = new URLSearchParams({
    format: 'jsonv2',
    q: trimmed,
    addressdetails: '1',
    limit: '5',
  })

  const response = await fetch(`${NOMINATIM_BASE}/search?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) {
    throw new Error('Location search failed. Please try again.')
  }

  const results = await response.json()
  if (!Array.isArray(results)) return []

  return results.map((item) => ({
    id: `${item.place_id}`,
    label: formatDisplayArea(item) || item.display_name,
    fullAddress: item.display_name || '',
    latitude: Number(Number(item.lat).toFixed(6)),
    longitude: Number(Number(item.lon).toFixed(6)),
  }))
}
