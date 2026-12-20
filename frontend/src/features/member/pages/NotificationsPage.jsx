import { Link } from 'react-router-dom'
import { MEMBER_NOTIFICATIONS } from '../data/memberMockData'

export default function NotificationsPage() {
  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-[30px] font-bold text-ink sm:text-[34px]">
            Notifications
          </h1>
          <p className="mt-2 text-[16px] text-muted">
            Nearby hospital request alerts and account updates.
          </p>
        </div>
        <Link
          to="/dashboard/availability"
          className="flex h-[46px] items-center justify-center rounded-[10px] border border-border bg-white px-5 text-[15px] font-semibold text-ink hover:bg-surface"
        >
          Alert preferences
        </Link>
      </div>

      <div className="mt-7 space-y-3">
        {MEMBER_NOTIFICATIONS.map((item) => (
          <div
            key={item.id}
            className="flex flex-col justify-between gap-3 rounded-[14px] border border-border bg-white p-5 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-[16px] font-bold text-ink">{item.title}</p>
                {item.type === 'urgent' && (
                  <span className="inline-flex h-6 items-center rounded-[6px] bg-soft-crimson px-2.5 text-[12px] font-semibold text-brand">
                    Urgent
                  </span>
                )}
                {item.type === 'verified' && (
                  <span className="inline-flex h-6 items-center rounded-[6px] bg-verified-bg px-2.5 text-[12px] font-semibold text-verified">
                    Verified
                  </span>
                )}
              </div>
              <p className="mt-1 text-[15px] text-muted">{item.detail}</p>
            </div>
            <span className="shrink-0 text-[13px] font-medium text-muted">
              {item.time}
            </span>
          </div>
        ))}
      </div>
    </>
  )
}
