import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../../auth/components/AuthShell'
import { useAuth } from '../../auth/components/AuthContext'

export default function VerifyContactPage({ onActionNotice }) {
  const { draft, updateDraft } = useAuth()
  const [email, setEmail] = useState(draft.email)
  const [phone, setPhone] = useState(draft.phone)
  const [verified, setVerified] = useState(false)

  const handleVerify = (e) => {
    e.preventDefault()
    updateDraft({ email, phone })
    setVerified(true)
    onActionNotice?.('Demo contact verification completed.')
  }

  return (
    <AuthShell
      eyebrow="Account Security • K09"
      title="Verify contact details"
      subtitle="Keep your email and phone verified so hospitals can reach you safely when you consent."
      illustration="/assets/illustrations/account-security.png"
      illustrationAlt="Verified contact security illustration"
      caption="Only shared after you explicitly agree."
    >
      <form onSubmit={handleVerify} className="space-y-5">
        {verified && (
          <span className="inline-flex h-[34px] items-center rounded-[10px] bg-verified-bg px-4 text-[13px] font-semibold text-verified">
            Contact details verified (demo)
          </span>
        )}
        <div>
          <label
            htmlFor="verify-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Email address
          </label>
          <input
            id="verify-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>
        <div>
          <label
            htmlFor="verify-phone"
            className="block text-[14px] font-semibold text-muted"
          >
            Phone number
          </label>
          <input
            id="verify-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>
        <button
          type="submit"
          className="flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          Send verification code
        </button>
        <Link
          to="/settings/security"
          className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand hover:bg-soft-crimson"
        >
          Back to security
        </Link>
      </form>
    </AuthShell>
  )
}
