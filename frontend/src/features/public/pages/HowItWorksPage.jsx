import { Link } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'
import { HOW_IT_WORKS_STEPS } from '../../../data/mockData'

export default function HowItWorksPage() {
  return (
    <PublicPageShell
      title="How BloodFlow works"
      subtitle="From verifying a hospital request to meeting volunteers safely at the donation centre."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-6 lg:min-h-[490px]">
          <div className="space-y-6">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div
                key={step.number}
                className="rounded-[12px] border border-border bg-white p-5"
              >
                <div className="flex items-start gap-4">
                  <span className="text-[18px] font-bold text-brand">
                    {step.number}
                  </span>
                  <div>
                    <h2 className="text-[19px] font-bold text-ink">
                      {step.title}
                    </h2>
                    <p className="mt-1.5 text-[15px] leading-[23px] text-muted">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/requests"
              className="flex h-[52px] items-center justify-center rounded-[10px] bg-brand px-7 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
            >
              Nearby requests
            </Link>
            <Link
              to="/donors"
              className="flex h-[52px] items-center justify-center rounded-[10px] border border-border bg-white px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-surface"
            >
              Find donors
            </Link>
          </div>
        </div>

        <div className="overflow-hidden rounded-[16px] bg-surface lg:col-span-6">
          <img
            src="/assets/illustrations/sign-in-donor-chair.png"
            alt="Volunteer donor resting in a blood donation chair"
            className="aspect-[4/3] w-full object-cover object-center lg:h-[490px] lg:aspect-auto"
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
