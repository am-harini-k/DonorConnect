import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'
import { useAuth } from '../components/AuthContext'

export default function PasswordResetPage({ onActionNotice }) {
  const { draft } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState('request') // 'request' (A05) | 'choose' (A06)
  const [email, setEmail] = useState(draft.email)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const handleRequest = (e) => {
    e.preventDefault()
    setStep('choose')
  }

  const handleReset = (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      onActionNotice?.('Passwords do not match. Please try again.')
      return
    }
    onActionNotice?.('Demo password updated. You can now sign in.')
    navigate('/sign-in')
  }

  if (step === 'choose') {
    return (
      <AuthShell
        eyebrow="Account Security"
        title="Choose a password"
        subtitle="Create a strong password to protect your BloodFlow account."
        illustration="/assets/illustrations/account-security.png"
        illustrationAlt="Account security shield illustration"
        caption="Keep your account safe and private."
      >
        <form onSubmit={handleReset} className="space-y-5">
          <div>
            <label
              htmlFor="new-password"
              className="block text-[14px] font-semibold text-muted"
            >
              New password
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-[14px] font-semibold text-muted"
            >
              Confirm password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>

          <button
            type="submit"
            className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
          >
            Update password
          </button>

          <Link
            to="/sign-in"
            className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
          >
            Back to sign in
          </Link>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      eyebrow="Password Recovery"
      title="Reset your password"
      subtitle="Enter your email address and we will guide you to set a new password."
      illustration="/assets/illustrations/password-recovery.png"
      illustrationAlt="Heart lock illustration representing password recovery"
      caption="We'll help you get back in safely."
    >
      <form onSubmit={handleRequest} className="space-y-5">
        <div>
          <label
            htmlFor="reset-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
        >
          Send reset link
        </button>

        <Link
          to="/sign-in"
          className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
        >
          Back to sign in
        </Link>
      </form>
    </AuthShell>
  )
}
