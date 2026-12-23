import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import LocationPickerField from '../../../components/common/LocationPickerField'
import { useAuth } from '../components/AuthContext'
import { BLOOD_GROUPS, LOCATION_OPTIONS } from '../../../data/mockData'
import {
  parseRadiusKm,
  resendVerificationEmail,
  updateMyAvailability,
  updateMyProfile,
} from '../../../services/authApi'

const STEPS = [
  'verify-email',
  'verify-phone',
  'details',
  'area',
  'profile',
  'alerts',
  'ready',
]

export default function OnboardingPage({ onActionNotice }) {
  const { step = 'verify-email' } = useParams()
  const navigate = useNavigate()
  const { draft, updateDraft, isSignedIn, setIsSignedIn, applyProfile, intendedPath, verifyEmail } = useAuth()
  const [emailOtp, setEmailOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [stepError, setStepError] = useState('')
  const [stepInfo, setStepInfo] = useState('')

  const activeStep = STEPS.includes(step) ? step : 'verify-email'
  const stepIndex = STEPS.indexOf(activeStep)

  const goNext = () => {
    const next = STEPS[stepIndex + 1]
    if (next) navigate(`/onboarding/${next}`)
  }

  const goPrev = () => {
    const prev = STEPS[stepIndex - 1]
    if (prev) navigate(`/onboarding/${prev}`)
    else navigate('/register')
  }

  const skipDonorSetup = () => {
    updateDraft({ donorProfileCompleted: false, availableToDonate: false })
    setIsSignedIn(true)
    navigate('/onboarding/ready')
  }

  const stepMeta = {
    'verify-email': {
      eyebrow: 'Step 1 of 6 • A03',
      title: 'Verify your email',
      subtitle: `Enter the 6-digit demo code sent to ${draft.email}.`,
      illustration: '/assets/illustrations/email-verification.png',
      illustrationAlt: 'Heart envelope illustration for email verification',
      caption: 'Confirm your email to protect your account.',
    },
    'verify-phone': {
      eyebrow: 'Step 2 of 6 • A04 (Optional)',
      title: 'Verify your phone',
      subtitle:
        'Phone OTP verification is not yet connected on the backend (email OTP only). You can save your number or skip this step for now.',
      illustration: '/assets/illustrations/phone-verification.png',
      illustrationAlt: 'Phone verification illustration',
      caption: 'Phone numbers are shared only with your consent.',
    },
    details: {
      eyebrow: 'Step 3 of 6 • A07',
      title: 'Your details',
      subtitle: 'Tell us the basics so hospitals can verify volunteer profiles.',
      illustration: '/assets/illustrations/sign-up-volunteer.png',
      illustrationAlt: 'Volunteer registration illustration',
      caption: 'Accurate details speed up emergency coordination.',
    },
    area: {
      eyebrow: 'Step 4 of 6 • A08',
      title: 'Choose your area',
      subtitle: 'We use your general area and radius to find nearby requests.',
      illustration: '/assets/illustrations/community-volunteers.png',
      illustrationAlt: 'Community volunteers illustration',
      caption: 'Match with verified requests within 5 km.',
    },
    profile: {
      eyebrow: 'Step 5 of 6 • A09 (Optional)',
      title: 'Volunteer profile',
      subtitle:
        'Optional: add your blood group and choose whether you are currently available to donate. You can change this anytime.',
      illustration: '/assets/illustrations/sign-in-donor-chair.png',
      illustrationAlt: 'Volunteer donor chair illustration',
      caption: 'Keep your blood group and availability ready.',
    },
    alerts: {
      eyebrow: 'Step 6 of 6 • A10',
      title: 'Local alerts',
      subtitle: 'Choose whether to receive urgent blood request alerts nearby.',
      illustration: '/assets/illustrations/phone-verification.png',
      illustrationAlt: 'Local alerts illustration',
      caption: 'Pause or resume emergency alerts anytime.',
    },
    ready: {
      eyebrow: 'Complete • A11',
      title: 'Your account is ready',
      subtitle: `Welcome, ${draft.fullName}. You can now browse verified requests or respond when needed.`,
      illustration: '/assets/illustrations/community-volunteers.png',
      illustrationAlt: 'Community volunteers celebrating setup completion',
      caption: "You're ready to help your community.",
    },
  }[activeStep]

  return (
    <AuthShell {...stepMeta}>
      {activeStep === 'verify-email' && (
        <div className="space-y-5">
          {stepError && (
            <p
              role="alert"
              className="rounded-[10px] border border-brand/25 bg-soft-crimson px-4 py-3 text-[14px] font-medium text-brand"
            >
              {stepError}
            </p>
          )}
          {stepInfo && (
            <p
              role="status"
              className="rounded-[10px] border border-verified/25 bg-verified-bg px-4 py-3 text-[14px] font-medium text-verified"
            >
              {stepInfo}
            </p>
          )}
          <div>
            <label
              htmlFor="email-otp"
              className="block text-[14px] font-semibold text-muted"
            >
              Verification code
            </label>
            <input
              id="email-otp"
              type="text"
              value={emailOtp}
              onChange={(e) => setEmailOtp(e.target.value)}
              placeholder="Enter 6-digit code"
              maxLength={8}
              className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[18px] font-semibold tracking-[0.25em] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setStepError('')
              setStepInfo('')
              if (!emailOtp.trim()) {
                setStepError('Please enter the verification code from your email.')
                return
              }
              setSubmitting(true)
              try {
                await verifyEmail({ email: draft.email, token: emailOtp.trim() })
                goNext()
              } catch (err) {
                setStepError(err.message || 'Email verification failed.')
              } finally {
                setSubmitting(false)
              }
            }}
            className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Verifying…' : 'Verify email'}
          </button>
          <button
            type="button"
            disabled={resending}
            onClick={async () => {
              setStepError('')
              setStepInfo('')
              setResending(true)
              try {
                await resendVerificationEmail({ email: draft.email })
                setStepInfo(`Verification email resent to ${draft.email}.`)
              } catch (err) {
                setStepError(err.message || 'Could not resend verification email.')
              } finally {
                setResending(false)
              }
            }}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[14px] font-semibold text-muted transition-colors hover:bg-surface hover:text-ink disabled:opacity-60"
          >
            {resending ? 'Resending…' : 'Resend code'}
          </button>
          <button
            type="button"
            onClick={goPrev}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
          >
            Back
          </button>
        </div>
      )}

      {activeStep === 'verify-phone' && (
        <div className="space-y-5">
          <div>
            <label
              htmlFor="phone-input"
              className="block text-[14px] font-semibold text-muted"
            >
              Phone number (optional)
            </label>
            <input
              id="phone-input"
              type="tel"
              value={draft.phone}
              onChange={(e) => updateDraft({ phone: e.target.value })}
              className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <p className="rounded-[10px] border border-border bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted">
            Phone OTP verification is deferred for a later backend phase. Email verification is currently active.
          </p>
          <button
            type="button"
            onClick={goNext}
            className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={goNext}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[14px] font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            Skip for now
          </button>
          <button
            type="button"
            onClick={goPrev}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
          >
            Back
          </button>
        </div>
      )}

      {activeStep === 'details' && (
        <div className="space-y-5">
          <div>
            <label
              htmlFor="detail-name"
              className="block text-[14px] font-semibold text-muted"
            >
              Full name
            </label>
            <input
              id="detail-name"
              type="text"
              value={draft.fullName}
              onChange={(e) => updateDraft({ fullName: e.target.value })}
              className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <div>
            <label
              htmlFor="detail-email"
              className="block text-[14px] font-semibold text-muted"
            >
              Email
            </label>
            <input
              id="detail-email"
              type="email"
              value={draft.email}
              onChange={(e) => updateDraft({ email: e.target.value })}
              className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={goPrev}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                updateDraft({ donorProfileCompleted: Boolean(draft.bloodGroup) })
                goNext()
              }}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Continue
            </button>
          </div>
          <button
            type="button"
            onClick={skipDonorSetup}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[14px] font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            Skip donor setup for now
          </button>
        </div>
      )}

      {activeStep === 'area' && (
        <div className="space-y-5">
          {stepError && (
            <p
              role="alert"
              className="rounded-[10px] border border-brand/25 bg-soft-crimson px-4 py-3 text-[14px] font-medium text-brand"
            >
              {stepError}
            </p>
          )}
          {stepInfo && (
            <p
              role="status"
              className="rounded-[10px] border border-verified/25 bg-verified-bg px-4 py-3 text-[14px] font-medium text-verified"
            >
              {stepInfo}
            </p>
          )}
          <LocationPickerField
            id="area-input"
            label="Area"
            area={draft.area}
            latitude={draft.latitude}
            longitude={draft.longitude}
            onChange={({ area, latitude, longitude }) =>
              updateDraft({ area, latitude, longitude })
            }
            onStatus={setStepInfo}
            onError={setStepError}
          />
          <div>
            <label
              htmlFor="area-radius"
              className="block text-[14px] font-semibold text-muted"
            >
              Alert radius
            </label>
            <select
              id="area-radius"
              value={draft.radius}
              onChange={(e) => updateDraft({ radius: e.target.value })}
              className="mt-2 h-[52px] w-full cursor-pointer rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            >
              {LOCATION_OPTIONS.map((opt) => (
                <option key={opt.radius} value={opt.radius}>
                  Within {opt.radius}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={goPrev}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                updateDraft({ donorProfileCompleted: Boolean(draft.bloodGroup) })
                goNext()
              }}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Continue
            </button>
          </div>
          <button
            type="button"
            onClick={skipDonorSetup}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[14px] font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            Skip donor setup for now
          </button>
        </div>
      )}

      {activeStep === 'profile' && (
        <div className="space-y-5">
          <div>
            <p className="text-[14px] font-semibold text-muted">Blood group</p>
            <div className="mt-2.5 grid grid-cols-4 gap-2.5">
              {BLOOD_GROUPS.map((group) => {
                const active = draft.bloodGroup === group
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => updateDraft({ bloodGroup: group })}
                    className={`flex h-[46px] cursor-pointer items-center justify-center rounded-[10px] text-[15px] font-semibold transition-colors ${active
                        ? 'bg-brand text-white'
                        : 'border border-border bg-white text-ink hover:bg-surface'
                      }`}
                  >
                    {group}
                  </button>
                )
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-[10px] border border-border bg-surface p-4">
            <span className="text-[15px] font-medium text-ink">
              Available to donate
            </span>
            <input
              type="checkbox"
              checked={draft.availableToDonate}
              onChange={(e) =>
                updateDraft({ availableToDonate: e.target.checked })
              }
              className="h-5 w-5 accent-brand"
            />
          </label>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={goPrev}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => {
                updateDraft({ donorProfileCompleted: Boolean(draft.bloodGroup) })
                goNext()
              }}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Continue
            </button>
          </div>
          <button
            type="button"
            onClick={skipDonorSetup}
            className="flex h-[42px] w-full cursor-pointer items-center justify-center rounded-[10px] text-[14px] font-semibold text-muted transition-colors hover:bg-surface hover:text-ink"
          >
            Skip donor setup for now
          </button>
        </div>
      )}

      {activeStep === 'alerts' && (
        <div className="space-y-5">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-[12px] border border-border bg-surface p-4">
            <div>
              <p className="text-[15px] font-semibold text-ink">
                Urgent request alerts
              </p>
              <p className="mt-1 text-[14px] text-muted">
                Notify me when a verified hospital request matches{' '}
                {draft.bloodGroup} within {draft.radius}.
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.alertsEnabled}
              onChange={(e) => updateDraft({ alertsEnabled: e.target.checked })}
              className="mt-1 h-5 w-5 shrink-0 accent-brand"
            />
          </label>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={goPrev}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
            >
              Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setStepError('')
                if (isSignedIn) {
                  setSubmitting(true)
                  try {
                    const radiusKm = parseRadiusKm(draft.radius)
                    const profilePayload = {
                      full_name: draft.fullName.trim() || undefined,
                      phone: draft.phone.trim() || null,
                      area_name: draft.area.trim() || null,
                      alert_radius_km: radiusKm,
                    }
                    if (draft.latitude != null && draft.longitude != null) {
                      profilePayload.latitude = draft.latitude
                      profilePayload.longitude = draft.longitude
                    }
                    const updatedProfile = await updateMyProfile(profilePayload)
                    const updatedAvail = await updateMyAvailability({
                      blood_group: draft.bloodGroup || null,
                      available_to_donate: Boolean(draft.availableToDonate),
                      alerts_enabled: Boolean(draft.alertsEnabled),
                      alert_radius_km: radiusKm,
                    })
                    applyProfile({ ...updatedProfile, ...updatedAvail })
                  } catch (err) {
                    setStepError(err.message || 'Could not save your onboarding preferences.')
                    setSubmitting(false)
                    return
                  } finally {
                    setSubmitting(false)
                  }
                } else {
                  setIsSignedIn(true)
                }
                goNext()
              }}
              className="flex h-[52px] flex-1 cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Finish setup'}
            </button>
          </div>
        </div>
      )}

      {activeStep === 'ready' && (
        <div className="space-y-5">
          <span className="inline-flex h-[34px] items-center rounded-[10px] bg-verified-bg px-4 text-[13px] font-semibold text-verified">
            Account ready
          </span>

          <dl className="space-y-3 rounded-[12px] bg-surface p-4 text-[14px]">
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-muted">Donor profile</dt>
              <dd className="font-semibold text-ink">
                {draft.bloodGroup ? draft.bloodGroup : 'Not added yet (optional)'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-muted">Availability</dt>
              <dd className="font-semibold text-ink">
                {draft.availableToDonate ? 'Active' : 'Paused'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-muted">Area</dt>
              <dd className="text-right font-semibold text-ink">
                {draft.area} ({draft.radius})
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-medium text-muted">Alerts</dt>
              <dd className="font-semibold text-ink">
                {draft.alertsEnabled ? 'Enabled' : 'Paused'}
              </dd>
            </div>
          </dl>

          <Link
            to={intendedPath || '/requests'}
            onClick={() =>
              onActionNotice?.(
                `Welcome, ${draft.fullName}! Your single BloodFlow account is ready.`
              )
            }
            className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
          >
            Continue
          </Link>
        </div>
      )}
    </AuthShell>
  )
}
