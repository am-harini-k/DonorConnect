import { Link } from 'react-router-dom'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function NearbyRequests({ selectedBloodGroup }) {
  return (
    <section
      id="nearby-requests"
      className="scroll-mt-20 bg-section-tint py-14 sm:py-16 lg:min-h-[425px] lg:py-[59px]"
      aria-labelledby="nearby-requests-heading"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-20">
        {/* Header Row */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2
              id="nearby-requests-heading"
              className="text-[30px] font-bold leading-tight text-ink sm:text-[37px]"
            >
              Blood requests near you
            </h2>
            <p className="mt-2.5 flex items-center gap-3 text-[16px] font-medium text-muted sm:text-[17px]">
              <span>Puducherry</span>
              <span aria-hidden="true">/</span>
              <span>Within 5 km</span>
            </p>
          </div>

          <Link
            to="/requests"
            className="flex h-[46px] w-full shrink-0 items-center justify-center rounded-[10px] border border-border bg-white px-5 text-[15px] font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-surface active:bg-border/40 sm:mt-3 sm:w-[180px]"
          >
            View all requests
          </Link>
        </div>

        {/* Cards Grid */}
        <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {NEARBY_REQUESTS.map((req) => {
            const isHighlighted = selectedBloodGroup === req.bloodGroup
            return (
              <article
                key={req.id}
                className={`flex min-h-[190px] flex-col justify-between rounded-[16px] border bg-white p-[21px] transition-shadow hover:shadow-sm ${
                  isHighlighted
                    ? 'border-brand ring-1 ring-brand/20'
                    : 'border-border'
                }`}
              >
                <div className="flex items-start gap-[17px]">
                  <Link
                    to={`/requests/${req.id}`}
                    className="flex h-[60px] w-[62px] shrink-0 items-center justify-center rounded-[10px] bg-soft-crimson transition-colors hover:bg-brand/15"
                  >
                    <span className="text-[15px] font-semibold text-brand">
                      {req.bloodGroup}
                    </span>
                  </Link>
                  <div className="min-w-0 pt-1">
                    <h3 className="truncate text-[20px] font-bold leading-snug text-ink sm:text-[21px]">
                      {req.hospital}
                    </h3>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 text-[15px] font-medium text-muted">
                      <span>{req.distance}</span>
                      <span aria-hidden="true">•</span>
                      <span>{req.units}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[15px] font-semibold text-verified">
                    {req.status}
                  </span>
                  <Link
                    to={`/requests/${req.id}`}
                    className="flex h-[45px] w-[154px] items-center justify-center gap-2 rounded-[10px] border border-border bg-white text-[15px] font-semibold text-ink transition-colors hover:border-ink/30 hover:bg-surface active:bg-border/40"
                  >
                    <span>View details</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
