import { Link } from 'react-router-dom'

const SETTINGS_LINKS = [
  {
    label: 'Account security',
    description: 'Sign-in alerts, two-step verification, and devices',
    to: '/settings/security',
  },
  {
    label: 'Change password',
    description: 'Update your BloodFlow password',
    to: '/settings/password',
  },
  {
    label: 'Verify contact details',
    description: 'Confirm your email address and phone number',
    to: '/settings/verify-contact',
  },
  {
    label: 'Active sessions',
    description: 'Sign out of other browsers and devices',
    to: '/settings/sessions',
  },
  {
    label: 'Privacy & consent',
    description: 'How BloodFlow protects donor contact details',
    to: '/privacy',
  },
  {
    label: 'Support',
    description: 'Contact the BloodFlow coordination team',
    to: '/support',
  },
]

export default function SettingsPage() {
  return (
    <>
      <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">Settings</h1>
      <p className="mt-2 text-[16px] text-muted">
        Manage account protection, privacy, and support options.
      </p>

      <div className="mt-8 max-w-[660px] space-y-3">
        {SETTINGS_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="flex items-center justify-between gap-4 rounded-[14px] border border-border bg-white p-5 transition-colors hover:bg-surface"
          >
            <div>
              <p className="text-[16px] font-bold text-ink">{item.label}</p>
              <p className="mt-0.5 text-[14px] text-muted">{item.description}</p>
            </div>
            <span className="text-[22px] text-muted" aria-hidden="true">›</span>
          </Link>
        ))}

        <Link
          to="/settings/sign-out"
          className="flex h-[54px] items-center justify-between rounded-[14px] border border-brand/25 bg-soft-crimson px-5 text-[16px] font-semibold text-brand transition-colors hover:bg-brand/10"
        >
          <span>Sign out</span>
          <span aria-hidden="true">›</span>
        </Link>
      </div>
    </>
  )
}
