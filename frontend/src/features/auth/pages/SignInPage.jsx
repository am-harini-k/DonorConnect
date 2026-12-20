import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../components/AuthContext'
import { sanitizeRedirectPath } from '../../../services/authApi'

export default function SignInPage({ onActionNotice }) {
  const { draft, loginMember, intendedPath, setIntendedPath } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(draft.email || '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nextPath = sanitizeRedirectPath(
    location.state?.from || searchParams.get('next') || intendedPath
  )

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
      const res = await loginMember({ email: email.trim(), password })
      const target = sanitizeRedirectPath(nextPath)
      onActionNotice?.(`Signed in as ${res.user?.email || email.trim()}.`)
      navigate(target, { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Member Sign In"
      title="Welcome back"
      subtitle="Sign in to manage requests and donations."
      illustration="/assets/illustrations/sign-in-donor-chair.png"
      illustrationAlt="Volunteer donor resting in a donation chair"
      caption="Every donation starts with a volunteer."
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
            htmlFor="signin-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Email
          </label>
          <input
            id="signin-email"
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
            htmlFor="signin-password"
            className="block text-[14px] font-semibold text-muted"
          >
            Password
          </label>
          <input
            id="signin-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>

        <div className="flex flex-col items-center justify-between gap-3 pt-1 sm:flex-row">
          <Link
            to="/forgot-password"
            className="flex h-[42px] items-center justify-center rounded-[10px] px-4 text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
          >
            Forgot password?
          </Link>
          <Link
            to="/register"
            className="flex h-[42px] items-center justify-center rounded-[10px] px-4 text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
          >
            Create account
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}
