import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/components/AuthContext'

export default function MyDonationsPage() {
  const { draft } = useAuth()

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
            My donations
          </h1>
          <p className="mt-2 text-[16px] text-muted">
            Confirmed donations are recorded separately by hospital staff after screening.
          </p>
        </div>
        <Link
          to="/dashboard/availability"
          className="flex h-[46px] items-center justify-center rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink hover:bg-surface"
        >
          Donation availability
        </Link>
      </div>

      <div className="mt-8 rounded-[16px] border border-border bg-surface p-8 text-center">
        <span className="inline-flex h-[34px] items-center rounded-[10px] bg-white px-4 text-[13px] font-semibold text-muted border border-border">
          Availability: {draft.availableToDonate ? 'Active' : 'Paused'}
        </span>
        <p className="mt-4 text-[20px] font-bold text-ink">No upcoming visit</p>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-muted">
          Respond to a verified request nearby to schedule your next hospital donation visit.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            to="/requests"
            className="flex h-[46px] items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
          >
            Browse nearby requests
          </Link>
        </div>
      </div>
    </>
  )
}
