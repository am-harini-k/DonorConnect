import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../../auth/components/AuthShell'

export default function SessionsPage() {
  const [ended, setEnded] = useState(false)

  if (ended) {
    return (
      <AuthShell
        eyebrow="Account Security • K12"
        title="Other sessions ended"
        subtitle="All other signed-in browsers and devices have been signed out (demo)."
        illustration="/assets/illustrations/account-security.png"
        illustrationAlt="Account security illustration"
        caption="Only this device remains active."
      >
        <div className="space-y-5">
          <span className="inline-flex h-[34px] items-center rounded-[10px] bg-verified-bg px-4 text-[13px] font-semibold text-verified">
            Other sessions ended
          </span>
          <Link
            to="/settings/security"
            className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Back to security
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      eyebrow="Account Security • K10"
      title="Sign out other devices?"
      subtitle="Keep this device signed in and end sessions on every other phone or browser."
      illustration="/assets/illustrations/account-security.png"
      illustrationAlt="Account security illustration"
      caption="A quick way to protect your account on shared devices."
    >
      <div className="space-y-5">
        <div className="rounded-[12px] bg-surface p-4 text-[14px] text-ink">
          <p className="font-semibold">Active demo sessions (2)</p>
          <p className="mt-1 text-muted">This browser • Active now</p>
          <p className="mt-1 text-muted">Mobile Chrome • Last active 2 hours ago</p>
        </div>
        <button
          type="button"
          onClick={() => setEnded(true)}
          className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          End other sessions
        </button>
        <Link
          to="/settings/security"
          className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
        >
          Cancel
        </Link>
      </div>
    </AuthShell>
  )
}
