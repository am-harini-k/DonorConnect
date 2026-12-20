import { Link } from 'react-router-dom'

const ACTIVITY_STEPS = [
  { num: '01', label: 'Verification', to: '/hospital/queue' },
  { num: '02', label: 'Donor coordination', to: '/hospital/coordination' },
  { num: '03', label: 'Confirm donated units', to: '/hospital/coordination' },
]

export default function HospitalOverviewPage() {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.08em] text-brand uppercase">
        Operations
      </p>
      <h1 className="mt-2 text-[32px] font-bold leading-tight text-ink sm:text-[39px]">
        Hospital overview
      </h1>
      <p className="mt-2 text-[17px] text-muted sm:text-[18px]">
        Bayview Hospital &nbsp;•&nbsp; Coordination desk
      </p>

      <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Operations Panel matching Figma S01 */}
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-7">
          <div className="space-y-6">
            <div>
              <p className="text-[14px] font-semibold text-muted">
                Active requests
              </p>
              <Link
                to="/hospital/requests"
                className="mt-2.5 flex h-[52px] items-center justify-between rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink transition-colors hover:border-brand/40"
              >
                <span>4 open &nbsp;/&nbsp; 1 urgent</span>
                <span className="text-[22px] text-muted" aria-hidden="true">›</span>
              </Link>
            </div>

            <div>
              <p className="text-[14px] font-semibold text-muted">
                Awaiting review
              </p>
              <Link
                to="/hospital/queue"
                className="mt-2.5 flex h-[52px] items-center justify-between rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink transition-colors hover:border-brand/40"
              >
                <span>2 documents</span>
                <span className="text-[22px] text-muted" aria-hidden="true">›</span>
              </Link>
            </div>

            <div>
              <p className="text-[14px] font-semibold text-muted">Alerts</p>
              <Link
                to="/hospital/alerts"
                className="mt-2.5 flex h-[52px] items-center justify-between rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink transition-colors hover:border-brand/40"
              >
                <span>1 needs attention</span>
                <span className="text-[22px] text-muted" aria-hidden="true">›</span>
              </Link>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/hospital/coordination"
              className="flex h-[52px] items-center justify-center rounded-[10px] bg-brand px-7 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover sm:w-[178px]"
            >
              Coordination
            </Link>
            <Link
              to="/hospital/queue"
              className="flex h-[52px] items-center justify-center rounded-[10px] border border-border bg-white px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-surface sm:w-[178px]"
            >
              Verify requests
            </Link>
          </div>
        </div>

        {/* Right Request Activity Card matching Figma S01 */}
        <div className="rounded-[18px] border border-border bg-white p-6 lg:col-span-5">
          <h2 className="text-[23px] font-bold text-ink">Request activity</h2>
          <p className="mt-1.5 text-[15px] font-medium text-muted">
            REQ101 &nbsp;/&nbsp; Bayview Hospital
          </p>

          <div className="mt-6 space-y-3">
            {ACTIVITY_STEPS.map((st) => (
              <Link
                key={st.num}
                to={st.to}
                className="flex h-[64px] items-center justify-between rounded-[10px] bg-surface px-4 transition-colors hover:bg-border/40"
              >
                <div className="flex items-center gap-5">
                  <span className="text-[15px] font-bold text-brand">
                    {st.num}
                  </span>
                  <span className="text-[16px] font-semibold text-ink">
                    {st.label}
                  </span>
                </div>
                <span className="text-[22px] font-semibold text-muted" aria-hidden="true">
                  ›
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}
