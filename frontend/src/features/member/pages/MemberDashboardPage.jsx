import { Link } from 'react-router-dom'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function MemberDashboardPage() {
  return (
    <>
      {/* Header Row matching Figma U01 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[30px] font-bold leading-tight text-ink sm:text-[34px]">
            My dashboard
          </h1>
          <p className="mt-2 text-[16px] text-muted">
            Request blood or see who needs help nearby.
          </p>
        </div>

        <Link
          to="/dashboard/notifications"
          className="flex h-[46px] w-full shrink-0 items-center justify-center gap-2 rounded-[10px] border border-border bg-white px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-surface sm:w-[206px]"
        >
          <span>Notifications</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* Primary Action Cards */}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Link
          to="/dashboard/request/new"
          className="flex min-h-[124px] flex-col justify-between rounded-[16px] bg-brand p-6 text-white transition-colors hover:bg-brand-hover active:bg-brand-active"
        >
          <span className="text-[22px] font-bold">I need blood</span>
          <span className="inline-flex items-center gap-2 text-[15px] font-medium">
            <span>Start a request</span>
            <span aria-hidden="true">→</span>
          </span>
        </Link>

        <Link
          to="/dashboard/explore"
          className="flex min-h-[124px] flex-col justify-between rounded-[16px] bg-ink p-6 text-white transition-colors hover:bg-ink/90"
        >
          <span className="text-[22px] font-bold">I want to donate</span>
          <span className="inline-flex items-center gap-2 text-[15px] font-medium">
            <span>Browse nearby requests</span>
            <span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>

      {/* My Activity */}
      <section className="mt-10" aria-labelledby="member-activity-heading">
        <h2
          id="member-activity-heading"
          className="text-[22px] font-bold text-ink"
        >
          My activity
        </h2>

        <div className="mt-4 max-w-[660px] space-y-2.5">
          <Link
            to="/dashboard/requests"
            className="flex h-[68px] items-center justify-between rounded-[12px] bg-surface px-4 transition-colors hover:bg-border/40"
          >
            <div className="flex items-center gap-6 sm:gap-12">
              <span className="w-[120px] text-[16px] font-semibold text-ink">
                Blood request
              </span>
              <span className="text-[15px] font-semibold text-ink sm:text-[16px]">
                No active request
              </span>
            </div>
            <span className="text-[25px] font-medium text-brand" aria-hidden="true">
              ›
            </span>
          </Link>

          <Link
            to="/dashboard/donations"
            className="flex h-[68px] items-center justify-between rounded-[12px] bg-surface px-4 transition-colors hover:bg-border/40"
          >
            <div className="flex items-center gap-6 sm:gap-12">
              <span className="w-[120px] text-[16px] font-semibold text-ink">
                Donation
              </span>
              <span className="text-[15px] font-semibold text-ink sm:text-[16px]">
                No upcoming visit
              </span>
            </div>
            <span className="text-[25px] font-medium text-brand" aria-hidden="true">
              ›
            </span>
          </Link>
        </div>
      </section>

      {/* Nearby Requests */}
      <section className="mt-10" aria-labelledby="member-nearby-heading">
        <div className="flex max-w-[660px] items-center justify-between gap-4">
          <h2
            id="member-nearby-heading"
            className="text-[22px] font-bold text-ink"
          >
            Nearby requests
          </h2>
          <Link
            to="/requests"
            className="text-[15px] font-semibold text-brand hover:text-brand-hover"
          >
            View all
          </Link>
        </div>

        <div className="mt-4 max-w-[660px] divide-y divide-border border-b border-border">
          {NEARBY_REQUESTS.map((req) => (
            <Link
              key={req.id}
              to={`/requests/${req.id}`}
              className="flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-surface/60"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex size-[52px] shrink-0 items-center justify-center rounded-[10px] bg-soft-crimson">
                  <span className="text-[17px] font-semibold text-brand">
                    {req.bloodGroup}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[17px] font-bold text-ink">
                    {req.hospital}
                  </p>
                  <p className="mt-0.5 text-[14px] font-medium text-muted">
                    {req.shortDistance} &nbsp;•&nbsp; {req.units}
                  </p>
                </div>
              </div>
              <span className="shrink-0 text-[15px] font-semibold text-brand">
                View details &nbsp;›
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
