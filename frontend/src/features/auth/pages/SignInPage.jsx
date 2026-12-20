import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../components/AuthContext'

export default function SignInPage({ onActionNotice }) {
  const { draft, updateDraft, setIsSignedIn, intendedPath, setIntendedPath } =
    useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(draft.email)
  const [password, setPassword] = useState('••••••••••')

  const nextPath =
    location.state?.from || searchParams.get('next') || intendedPath || '/dashboard'

  useEffect(() => {
    const incoming = location.state?.from || searchParams.get('next')
    if (incoming && incoming !== '/sign-in' && incoming !== '/register' && incoming !== '/') {
      setIntendedPath(incoming)
    }
  }, [location.state, searchParams, setIntendedPath])

  const handleSubmit = (e) => {
    e.preventDefault()
    updateDraft({ email })
    setIsSignedIn(true)
    const target =
      !nextPath || nextPath === '/sign-in' || nextPath === '/register' || nextPath === '/'
        ? '/dashboard'
        : nextPath
    onActionNotice?.(
      `Demo sign in successful for ${email}.`
    )
    navigate(target, { replace: true })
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
        >
          Sign in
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
