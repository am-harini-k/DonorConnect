import { useEffect, useRef, useState } from 'react'
import { reverseGeocode, searchLocations } from '../../services/locationService'

/**
 * Reusable area/address picker with:
 * 1) Forward geocoding (type-to-search autocomplete -> area + lat/lon)
 * 2) Reverse geocoding ("Use current location" GPS -> readable area + lat/lon)
 */
export default function LocationPickerField({
  id = 'area-picker',
  label = 'General area',
  area = '',
  latitude = null,
  longitude = null,
  onChange,
  onStatus,
  onError,
}) {
  const [suggestions, setSuggestions] = useState([])
  const [open, setOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const userTypingRef = useRef(false)
  const containerRef = useRef(null)

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Debounced forward geocoding search when user types
  useEffect(() => {
    if (!userTypingRef.current) return undefined
    const query = area.trim()
    if (query.length < 3) {
      setSuggestions([])
      setOpen(false)
      setSearching(false)
      return undefined
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setSearching(true)
      try {
        const results = await searchLocations(query, controller.signal)
        setSuggestions(results)
        setOpen(results.length > 0)
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setSuggestions([])
          setOpen(false)
        }
      } finally {
        setSearching(false)
      }
    }, 400)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [area])

  const handleSelectSuggestion = (item) => {
    userTypingRef.current = false
    setOpen(false)
    setSuggestions([])
    onError?.('')
    onChange({
      area: item.label,
      latitude: item.latitude,
      longitude: item.longitude,
    })
    onStatus?.(`Selected location: ${item.label}`)
  }

  const handleUseCurrentLocation = () => {
    onError?.('')
    onStatus?.('')
    if (!navigator.geolocation) {
      onError?.('Geolocation is not supported by your browser.')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6))
        const lng = Number(pos.coords.longitude.toFixed(6))
        userTypingRef.current = false
        setOpen(false)

        try {
          const result = await reverseGeocode(lat, lng)
          onChange({
            area: result.label || area,
            latitude: result.latitude,
            longitude: result.longitude,
          })
          onStatus?.(
            result.label
              ? `Detected area: ${result.label}`
              : 'Current GPS coordinates captured.'
          )
        } catch {
          onChange({ area, latitude: lat, longitude: lng })
          onStatus?.('GPS coordinates captured (address lookup unavailable).')
        } finally {
          setLocating(false)
        }
      },
      (geoErr) => {
        setLocating(false)
        onError?.(
          geoErr.code === 1
            ? 'Location permission denied. Please allow access or type your area to search.'
            : 'Could not detect your location. Please type your area to search.'
        )
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="block text-[14px] font-semibold text-muted"
      >
        {label}
      </label>

      <div className="relative mt-2">
        <input
          id={id}
          type="text"
          value={area}
          autoComplete="off"
          placeholder="Type area, street, or city (e.g., White Town, Puducherry)"
          onChange={(e) => {
            userTypingRef.current = true
            onChange({
              area: e.target.value,
              latitude,
              longitude,
            })
          }}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true)
          }}
          className="h-[52px] w-full rounded-[9px] border border-border bg-white px-4 pr-20 text-[16px] text-ink placeholder:text-muted/60 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
        />
        {searching && (
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[12px] font-medium text-muted">
            Searching…
          </span>
        )}

        {/* Autocomplete Dropdown */}
        {open && suggestions.length > 0 && (
          <ul
            role="listbox"
            className="absolute z-30 mt-1.5 max-h-60 w-full overflow-y-auto rounded-[12px] border border-border bg-white py-1 shadow-lg"
          >
            {suggestions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  onClick={() => handleSelectSuggestion(item)}
                  className="flex w-full cursor-pointer flex-col items-start px-4 py-2.5 text-left transition-colors hover:bg-surface"
                >
                  <span className="text-[14px] font-semibold text-ink">
                    {item.label}
                  </span>
                  <span className="line-clamp-1 text-[12px] text-muted">
                    {item.fullAddress}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex h-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-surface disabled:opacity-60"
        >
          {locating ? 'Locating address…' : 'Use current location'}
        </button>

        {latitude != null && longitude != null && (
          <span className="text-[13px] font-medium text-verified">
            GPS: {latitude}, {longitude}
          </span>
        )}
      </div>
    </div>
  )
}
