import { useEffect, useState } from 'react'
import LocationPickerField from '../../../components/common/LocationPickerField'
import { useAuth } from '../../auth/components/AuthContext'
import {
  formatRadiusLabel,
  getMyProfile,
  parseRadiusKm,
  updateMyProfile,
} from '../../../services/authApi'

export default function ProfilePage({ onActionNotice }) {
  const { draft, isSignedIn, applyProfile, updateDraft } = useAuth()
  const [fullName, setFullName] = useState(draft.fullName)
  const [phone, setPhone] = useState(draft.phone)
  const [area, setArea] = useState(draft.area)
  const [latitude, setLatitude] = useState(draft.latitude ?? null)
  const [longitude, setLongitude] = useState(draft.longitude ?? null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    setFullName(draft.fullName || '')
    setPhone(draft.phone || '')
    setArea(draft.area || '')
    setLatitude(draft.latitude ?? null)
    setLongitude(draft.longitude ?? null)
  }, [draft.fullName, draft.phone, draft.area, draft.latitude, draft.longitude])

  useEffect(() => {
    if (!isSignedIn) return undefined
    let active = true
    setLoading(true)
    setError('')
    getMyProfile()
      .then((profile) => {
        if (!active || !profile) return
        applyProfile(profile)
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isSignedIn, applyProfile])

  const handleSave = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    const payload = {
      full_name: fullName.trim(),
      phone: phone.trim() || null,
      area_name: area.trim() || null,
      alert_radius_km: parseRadiusKm(draft.radius),
    }

    if (latitude !== null && longitude !== null) {
      payload.latitude = latitude
      payload.longitude = longitude
    }

    if (!isSignedIn) {
      updateDraft({
        fullName: payload.full_name,
        phone: payload.phone || '',
        area: payload.area_name || '',
        latitude,
        longitude,
        radius: formatRadiusLabel(payload.alert_radius_km),
      })
      setSuccess('Profile updated in local demo preview.')
      onActionNotice?.('Personal details updated (demo).')
      return
    }

    setSaving(true)
    try {
      const updated = await updateMyProfile(payload)
      applyProfile(updated)
      setSuccess('Your profile has been saved.')
      onActionNotice?.('Personal details updated.')
    } catch (err) {
      setError(err.message || 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
        My profile
      </h1>
      <p className="mt-2 text-[16px] text-muted">
        Manage your personal details and general area. Your phone number stays private unless you consent.
      </p>

      <form
        onSubmit={handleSave}
        className="mt-8 max-w-[660px] space-y-5 rounded-[16px] bg-surface p-6"
      >
        {loading && (
          <p className="rounded-[10px] border border-border bg-white px-4 py-3 text-[14px] text-muted">
            Loading your profile…
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-[10px] border border-brand/25 bg-soft-crimson px-4 py-3 text-[14px] font-medium text-brand"
          >
            {error}
          </p>
        )}
        {success && (
          <p
            role="status"
            className="rounded-[10px] border border-verified/25 bg-verified-bg px-4 py-3 text-[14px] font-medium text-verified"
          >
            {success}
          </p>
        )}

        <div>
          <label
            htmlFor="prof-name"
            className="block text-[14px] font-semibold text-muted"
          >
            Full name
          </label>
          <input
            id="prof-name"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="prof-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Email (read-only)
          </label>
          <input
            id="prof-email"
            type="email"
            readOnly
            value={draft.email}
            className="mt-2 h-[52px] w-full cursor-not-allowed rounded-[9px] border border-border bg-white/70 px-4 text-[16px] text-muted"
          />
        </div>

        <div>
          <label
            htmlFor="prof-phone"
            className="block text-[14px] font-semibold text-muted"
          >
            Phone number
          </label>
          <input
            id="prof-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <LocationPickerField
          id="prof-area"
          label="General area"
          area={area}
          latitude={latitude}
          longitude={longitude}
          onChange={({ area: nextArea, latitude: nextLat, longitude: nextLng }) => {
            setArea(nextArea)
            setLatitude(nextLat)
            setLongitude(nextLng)
          }}
          onStatus={setSuccess}
          onError={setError}
        />

        <button
          type="submit"
          disabled={saving || loading}
          className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60 sm:w-[200px]"
        >
          {saving ? 'Saving…' : 'Save details'}
        </button>
      </form>
    </>
  )
}
