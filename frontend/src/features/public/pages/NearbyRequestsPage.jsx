import { Link, useNavigate } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function NearbyRequestsPage() {
  const navigate = useNavigate()

  return (
    <PublicPageShell
      title="Nearby requests"
      subtitle="Verified requests within 5 km of Puducherry."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left panel matching Figma P03 */}
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-5 lg:min-h-[490px]">
          <div className="space-y-6">
            {NEARBY_REQUESTS.map((req) => (
              <div key={req.id}>
                <p className="text-[14px] font-semibold text-muted">
                  {req.bloodGroup} &nbsp;•&nbsp; {req.hospital}
                </p>
                <Link
                  to={`/requests/${req.id}`}
                  className="mt-2.5 flex h-[52px] w-full items-center justify-between rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink transition-colors hover:border-brand/50 hover:bg-soft-crimson/30"
                >
                  <span>
                    {req.shortDistance} &nbsp;/&nbsp; {req.units}
                  </span>
                  <span className="text-[22px] leading-none text-muted" aria-hidden="true">
                    ›
                  </span>
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/map"
              className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[178px]"
            >
              View map
            </Link>
            <Link
              to="/"
              className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-surface sm:w-[195px]"
            >
              Back to home
            </Link>
          </div>
        </div>

        {/* Right map */}
        <div className="lg:col-span-7">
          <RequestMapCard
            activeRequestId="bayview-hospital"
            onPinClick={(pin) => navigate(`/requests/${pin.requestId}`)}
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
