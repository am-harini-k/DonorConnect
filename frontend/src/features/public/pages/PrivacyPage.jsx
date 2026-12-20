import { Link } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'

const PRINCIPLES = [
  {
    title: 'Private by default',
    description:
      'Exact donor addresses and phone numbers are never publicly listed. Search views show only general area and blood group availability.',
  },
  {
    title: 'Explicit consent before sharing',
    description:
      'Your contact information is shared only after you actively respond and agree to connect for a specific verified hospital request.',
  },
  {
    title: 'Hospital screening & confirmation',
    description:
      'Hospital staff handle medical screening and confirm every donated unit separately from volunteer commitments.',
  },
]

export default function PrivacyPage() {
  return (
    <PublicPageShell
      title="Privacy and consent"
      subtitle="How BloodFlow protects donor contact details and supports safe hospital coordination."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-6 lg:min-h-[490px]">
          <div className="space-y-4">
            {PRINCIPLES.map((item) => (
              <div
                key={item.title}
                className="rounded-[12px] border border-border bg-white p-5"
              >
                <h2 className="text-[18px] font-bold text-ink">{item.title}</h2>
                <p className="mt-1.5 text-[15px] leading-[23px] text-muted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/requests"
              className="flex h-[52px] items-center justify-center rounded-[10px] bg-brand px-7 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
            >
              View nearby requests
            </Link>
            <Link
              to="/"
              className="flex h-[52px] items-center justify-center rounded-[10px] border border-border bg-white px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
            >
              Back to home
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-[16px] bg-surface lg:col-span-6">
          <img
            src="/assets/illustrations/account-security.png"
            alt="Shield illustration representing donor account security and privacy"
            className="aspect-[4/3] w-full object-cover object-center lg:h-[490px] lg:aspect-auto"
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
