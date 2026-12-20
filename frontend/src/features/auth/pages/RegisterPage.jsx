import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../components/AuthContext'

export default function RegisterPage() {
  const { draft, updateDraft, setIntendedPath } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [fullName, setFullName] = useState(draft.fullName)
  const [email, setEmail] = useState(draft.email)
  const [password, setPassword] = useState('••••••••••')

  useEffect(() => {
    const incoming = location.state?.from || searchParams.get('next')
    if (incoming && incoming !== '/sign-in' && incoming !== '/register') {
      setIntendedPath(incoming)
    }
  }, [location.state, searchParams, setIntendedPath])

  const handleSubmit = (e) => {
    e.preventDefault()
    updateDraft({ fullName, email })
    navigate('/onboarding/verify-email')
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
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
        >
          Create account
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
