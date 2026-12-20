import { Link } from 'react-router-dom'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function HospitalRequestsPage() {
  return (
    <>
      <p className="text-[13px] font-bold tracking-[0.06em] text-brand uppercase">
        Emergency Desk • S07
      </p>
      <h1 className="mt-1 text-[30px] font-bold text-ink sm:text-[34px]">
        Emergency requests
      </h1>

      <div className="mt-7 space-y-4">
        {NEARBY_REQUESTS.map((req) => (
          <div
            key={req.id}
            className="flex flex-col justify-between gap-4 rounded-[16px] border border-border bg-white p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-4">
              <div className="flex size-[54px] shrink-0 items-center justify-center rounded-[10px] bg-soft-crimson text-[17px] font-bold text-brand">
                {req.bloodGroup}
              </div>
              <div>
                <p className="text-[17px] font-bold text-ink">
                  {req.code} — {req.hospital}
                </p>
                <p className="text-[14px] text-muted">
                  {req.units} • {req.neededBy} • {req.department}
                </p>
              </div>
            </div>
            <Link
              to="/hospital/coordination"
              className="flex h-[44px] items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-semibold text-white hover:bg-brand-hover"
            >
              Coordinate
            </Link>
          </div>
        ))}
      </div>
    </>
  )
}
