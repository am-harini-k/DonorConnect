import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../../auth/components/AuthShell'
import { useAuth } from '../../auth/components/AuthContext'

export default function SignOutPage({ onActionNotice }) {
  const { setIsSignedIn } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = () => {
    setIsSignedIn(false)
    onActionNotice?.('Signed out of your demo BloodFlow session.')
    navigate('/')
  }

  return (
    <AuthShell
      eyebrow="Account Security • K08"
      title="Sign out?"
      subtitle="You can sign back in anytime using your single BloodFlow account."
      illustration="/assets/illustrations/account-security.png"
      illustrationAlt="Account security illustration"
      caption="Your saved preferences stay ready for next time."
    >
      <div className="space-y-4">
        <button
          type="button"
          onClick={handleSignOut}
          className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          Sign out
        </button>
        <Link
          to="/settings/security"
          className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
        >
          Stay signed in
        </Link>
      </div>
    </AuthShell>
  )
}
