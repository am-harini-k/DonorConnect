import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../../auth/components/AuthShell'

export default function ChangePasswordPage({ onActionNotice }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [updated, setUpdated] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      onActionNotice?.('New passwords do not match.')
      return
    }
    setUpdated(true)
  }

  if (updated) {
    return (
      <AuthShell
        eyebrow="Account Security • K11"
        title="Password updated"
        subtitle="Your demo account password has been changed safely."
        illustration="/assets/illustrations/account-security.png"
        illustrationAlt="Account security confirmation shield"
        caption="Use your new password the next time you sign in."
      >
        <div className="space-y-5">
          <span className="inline-flex h-[34px] items-center rounded-[10px] bg-verified-bg px-4 text-[13px] font-semibold text-verified">
            Password updated
          </span>
          <p className="text-[15px] leading-[24px] text-muted">
            Demo only — no real credentials were modified on a server.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/settings/security"
              className="flex h-[52px] flex-1 items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
            >
              Back to security
            </Link>
            <Link
              to="/settings/sessions"
              className="flex h-[52px] flex-1 items-center justify-center rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink hover:bg-surface"
            >
              Review devices
            </Link>
          </div>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      eyebrow="Account Security • K07"
      title="Change password"
      subtitle="Enter your current password and choose a new one."
      illustration="/assets/illustrations/account-security.png"
      illustrationAlt="Shield illustration representing password security"
      caption="Choose a strong password you don't use elsewhere."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="current-pw"
            className="block text-[14px] font-semibold text-muted"
          >
            Current password
          </label>
          <input
            id="current-pw"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1.5 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>
        <div>
          <label
            htmlFor="new-pw"
            className="block text-[14px] font-semibold text-muted"
          >
            New password
          </label>
          <input
            id="new-pw"
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1.5 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>
        <div>
          <label
            htmlFor="confirm-pw"
            className="block text-[14px] font-semibold text-muted"
          >
            Confirm new password
          </label>
          <input
            id="confirm-pw"
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1.5 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          Save new password
        </button>
        <Link
          to="/settings/security"
          className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand hover:bg-soft-crimson"
        >
          Cancel
        </Link>
      </form>
    </AuthShell>
  )
}
