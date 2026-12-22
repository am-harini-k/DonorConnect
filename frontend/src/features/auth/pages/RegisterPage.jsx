import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../components/AuthContext'
import { sanitizeRedirectPath } from '../../../services/authApi'

export default function RegisterPage() {
  const { draft, updateDraft, registerMember, setIntendedPath } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [fullName, setFullName] = useState(draft.fullName || '')
  const [email, setEmail] = useState(draft.email || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const rawIncoming = location.state?.from || searchParams.get('next')
    if (!rawIncoming) return
    const safeIncoming = sanitizeRedirectPath(rawIncoming, '')
    if (safeIncoming) {
      setIntendedPath(safeIncoming)
    }
  }, [location.state, searchParams, setIntendedPath])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const cleanName = fullName.trim()
      const cleanEmail = email.trim()
      const res = await registerMember({
        full_name: cleanName,
        email: cleanEmail,
        password,
      })
      updateDraft({ fullName: cleanName, email: cleanEmail })
      if (res.requires_email_verification) {
        navigate('/onboarding/verify-email')
      } else {
        navigate('/onboarding/details')
      }
    } catch (err) {
      setError(err.message || 'Unable to create account. Please review your details.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Create an Account"
      title="Create your account"
      subtitle="Use the same account to give or request blood."
      illustration="/assets/illustrations/sign-up-volunteer.png"
      illustrationAlt="Volunteer registering to donate blood"
      caption="Join your local donor community."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-[10px] border border-brand/25 bg-soft-crimson px-4 py-3 text-[14px] font-medium text-brand"
          >
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="reg-name"
            className="block text-[14px] font-semibold text-muted"
          >
            Full name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.org"
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="block text-[14px] font-semibold text-muted"
          >
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters (letters & numbers)"
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <Link
          to="/sign-in"
          className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
        >
          Already registered? Sign in
        </Link>
      </form>
    </AuthShell>
  )
}
