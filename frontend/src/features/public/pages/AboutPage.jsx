import { Link } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'

const HIGHLIGHTS = [
  {
    title: 'Hospital-verified requests',
    description:
      'Every listed request includes hospital coordinates, required blood group, and unit count verified before outreach.',
  },
  {
    title: 'Consent-first communication',
    description:
      'Donors stay in control of their phone number and decide when to share contact details with a requester or hospital desk.',
  },
  {
    title: 'Local 5 km coordination',
    description:
      'Location-based matching reduces response time by connecting urgent needs with eligible nearby volunteers.',
  },
]

export default function AboutPage() {
  return (
    <PublicPageShell
      title="About BloodFlow"
      subtitle="Connecting voluntary blood donors with people in need through location-based matching and emergency request coordination."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-6 lg:min-h-[490px]">
          <div className="space-y-4">
            {HIGHLIGHTS.map((item) => (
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
              to="/privacy"
              className="flex h-[52px] items-center justify-center rounded-[10px] bg-brand px-7 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
            >
              Privacy and consent
            </Link>
            <Link
              to="/support"
              className="flex h-[52px] items-center justify-center rounded-[10px] border border-border bg-white px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
            >
              Contact support
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-[16px] bg-surface lg:col-span-6">
          <img
            src="/assets/illustrations/community-volunteers.png"
            alt="Community blood donation volunteers working together"
            className="aspect-[4/3] w-full object-cover object-center lg:h-[490px] lg:aspect-auto"
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
