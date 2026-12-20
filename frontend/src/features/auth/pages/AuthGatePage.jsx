import { Link, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell'

export default function AuthGatePage({ mode = 'request' }) {
  const [searchParams] = useSearchParams()
  const isDonation = mode === 'donation'
  const next =
    searchParams.get('next') || (isDonation ? '/requests' : '/donors')

  return (
    <AuthShell
      eyebrow={isDonation ? 'Continue • G02' : 'Continue • G01'}
      title={isDonation ? 'Continue to donation' : 'Continue to request'}
      subtitle={
        isDonation
          ? 'Sign in or create a free BloodFlow account to respond to verified hospital requests with consent.'
          : 'Sign in or create a free BloodFlow account to coordinate a blood request safely.'
      }
      illustration={
        isDonation
          ? '/assets/illustrations/sign-in-donor-chair.png'
          : '/assets/illustrations/sign-up-volunteer.png'
      }
      illustrationAlt={
        isDonation
          ? 'Donor resting in donation chair'
          : 'Volunteer registration illustration'
      }
      caption="One account lets you both request blood and donate."
    >
      <div className="space-y-4">
        <Link
          to="/sign-in"
          state={{ from: next }}
          className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          Sign in to continue
        </Link>
        <Link
          to="/register"
          state={{ from: next }}
          className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
        >
          Create a single account
        </Link>
        <Link
          to={next}
          className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[14px] font-semibold text-muted hover:bg-surface hover:text-ink"
        >
          Go back
        </Link>
      </div>
    </AuthShell>
  )
}
