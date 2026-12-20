import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell'

export default function StaffSignInPage({ onActionNotice }) {
  const navigate = useNavigate()
  const [hospitalEmail, setHospitalEmail] = useState('coordinator@bayview.org')
  const [staffCode, setStaffCode] = useState('••••••••••')

  const handleSubmit = (e) => {
    e.preventDefault()
    onActionNotice?.(
      `Demo hospital sign in for ${hospitalEmail}.`
    )
    navigate('/hospital')
  }

  return (
    <AuthShell
      eyebrow="Hospital Portal • S00"
      title="Hospital staff sign in"
      subtitle="Verify blood requests, coordinate donors, and confirm donated units."
      illustration="/assets/illustrations/hospital-staff.png"
      illustrationAlt="Hospital staff coordinating blood donations"
      caption="For verified hospital blood bank coordinators."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="staff-email"
            className="block text-[14px] font-semibold text-muted"
          >
            Hospital email
          </label>
          <input
            id="staff-email"
            type="email"
            required
            value={hospitalEmail}
            onChange={(e) => setHospitalEmail(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <div>
          <label
            htmlFor="staff-password"
            className="block text-[14px] font-semibold text-muted"
          >
            Password
          </label>
          <input
            id="staff-password"
            type="password"
            required
            value={staffCode}
            onChange={(e) => setStaffCode(e.target.value)}
            className="mt-2 h-[52px] w-full rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
          />
        </div>

        <button
          type="submit"
          className="mt-2 flex h-[52px] w-full cursor-pointer items-center justify-center rounded-[10px] bg-brand text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
        >
          Sign in to hospital portal
        </button>

        <p className="rounded-[10px] bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted">
          Hospital staff accounts are restricted to authorised invitations only
          and cannot be self-registered.
        </p>

        <Link
          to="/sign-in"
          className="flex h-[42px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold text-brand transition-colors hover:bg-soft-crimson"
        >
          Member sign in instead
        </Link>
      </form>
    </AuthShell>
  )
}
