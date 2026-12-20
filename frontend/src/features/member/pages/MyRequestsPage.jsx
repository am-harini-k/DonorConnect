import { Link } from 'react-router-dom'

export default function MyRequestsPage() {
  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
            My requests
          </h1>
          <p className="mt-2 text-[16px] text-muted">
            Track blood requests you submit and hospital verification updates.
          </p>
        </div>
        <Link
          to="/dashboard/request/new"
          className="flex h-[46px] items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white hover:bg-brand-hover"
        >
          Start a request
        </Link>
      </div>

      <div className="mt-8 rounded-[16px] border border-border bg-surface p-8 text-center">
        <p className="text-[20px] font-bold text-ink">No active blood request</p>
        <p className="mx-auto mt-2 max-w-md text-[15px] text-muted">
          The requester submission wizard (Chapter R01–R15) will connect here in the next phase.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            to="/requests"
            className="flex h-[46px] items-center justify-center rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink hover:bg-surface"
          >
            Browse nearby requests
          </Link>
        </div>
      </div>
    </>
  )
}
