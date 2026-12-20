import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../../auth/components/AuthShell'

export default function AccountSecurityPage() {
  const [signInAlerts, setSignInAlerts] = useState(true)
  const [twoStep, setTwoStep] = useState('SMS code')

  return (
    <AuthShell
      eyebrow="Account Security • K02"
      title="Account security"
      subtitle="Manage sign-in protection, password updates, and other devices."
      illustration="/assets/illustrations/account-security.png"
      illustrationAlt="Shield illustration representing account security"
      caption="Your phone number stays hidden unless you agree to share it for a request."
    >
      <div className="space-y-4">
        {/* Sign-in alerts toggle */}
        <div className="rounded-[14px] bg-surface p-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[16px] font-semibold text-ink">
              Sign-in alerts
            </span>
            <span
              className={`text-[14px] font-semibold ${
                signInAlerts ? 'text-verified' : 'text-muted'
              }`}
            >
              {signInAlerts ? 'On' : 'Off'}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSignInAlerts(true)}
              className={`h-[44px] cursor-pointer rounded-[10px] text-[14px] font-semibold transition-colors ${
                signInAlerts
                  ? 'bg-brand text-white'
                  : 'border border-border bg-white text-ink hover:bg-surface'
              }`}
            >
              On
            </button>
            <button
              type="button"
              onClick={() => setSignInAlerts(false)}
              className={`h-[44px] cursor-pointer rounded-[10px] text-[14px] font-semibold transition-colors ${
                !signInAlerts
                  ? 'bg-brand text-white'
                  : 'border border-border bg-white text-ink hover:bg-surface'
              }`}
            >
              Off
            </button>
          </div>
        </div>

        {/* Two-step sign-in */}
        <div className="rounded-[14px] bg-surface p-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[16px] font-semibold text-ink">
              Two-step sign-in
            </span>
            <span className="text-[14px] font-semibold text-verified">
              {twoStep}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {['SMS code', 'Email code'].map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => setTwoStep(method)}
                className={`h-[44px] cursor-pointer rounded-[10px] text-[14px] font-semibold transition-colors ${
                  twoStep === method
                    ? 'bg-brand text-white'
                    : 'border border-border bg-white text-ink hover:bg-surface'
                }`}
              >
                {method}
              </button>
            ))}
          </div>
        </div>

        {/* Quick security links */}
        <div className="space-y-2.5 pt-2">
          <Link
            to="/settings/password"
            className="flex h-[52px] items-center justify-between rounded-[10px] border border-border bg-white px-4 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
          >
            <span>Change password</span>
            <span className="text-muted" aria-hidden="true">›</span>
          </Link>
          <Link
            to="/settings/verify-contact"
            className="flex h-[52px] items-center justify-between rounded-[10px] border border-border bg-white px-4 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
          >
            <span>Verify contact details</span>
            <span className="text-muted" aria-hidden="true">›</span>
          </Link>
          <Link
            to="/settings/sessions"
            className="flex h-[52px] items-center justify-between rounded-[10px] border border-border bg-white px-4 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
          >
            <span>Sign out other devices</span>
            <span className="text-muted" aria-hidden="true">›</span>
          </Link>
          <Link
            to="/settings/sign-out"
            className="flex h-[52px] items-center justify-between rounded-[10px] border border-brand/25 bg-soft-crimson px-4 text-[15px] font-semibold text-brand transition-colors hover:bg-brand/10"
          >
            <span>Sign out</span>
            <span aria-hidden="true">›</span>
          </Link>
        </div>
      </div>
    </AuthShell>
  )
}
