import { useState } from 'react'
import { Link } from 'react-router-dom'
import PublicPageShell from '../../../components/layout/PublicPageShell'
import RequestMapCard from '../../../components/common/RequestMapCard'
import { NEARBY_REQUESTS } from '../../../data/mockData'

export default function RequestMapPage() {
  const [selectedId, setSelectedId] = useState(NEARBY_REQUESTS[0].id)
  const selected =
    NEARBY_REQUESTS.find((r) => r.id === selectedId) ?? NEARBY_REQUESTS[0]

  return (
    <PublicPageShell
      title="Request map"
      subtitle="Select a hospital to see its request."
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left selection panel matching Figma P04 */}
        <div className="flex flex-col justify-between rounded-[18px] bg-surface p-6 sm:p-[26px] lg:col-span-5 lg:min-h-[490px]">
          <div className="space-y-6">
            <div>
              <p className="text-[14px] font-semibold text-muted">Area</p>
              <div className="mt-2.5 flex h-[52px] items-center rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink">
                {selected.area}
              </div>
            </div>

            <div>
              <label
                htmlFor="request-map-hospital"
                className="block text-[14px] font-semibold text-muted"
              >
                Hospital
              </label>
              <div className="relative mt-2.5">
                <select
                  id="request-map-hospital"
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="h-[52px] w-full cursor-pointer appearance-none rounded-[9px] border border-border bg-white px-4 pr-10 text-[16px] font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                >
                  {NEARBY_REQUESTS.map((req) => (
                    <option key={req.id} value={req.id}>
                      {`${req.hospital}   •   ${req.shortDistance}`}
                    </option>
                  ))}
                </select>
                <span
                  className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-[22px] leading-none text-muted"
                  aria-hidden="true"
                >
                  ›
                </span>
              </div>
            </div>

            <div>
              <p className="text-[14px] font-semibold text-muted">Blood group</p>
              <div className="mt-2.5 flex h-[52px] items-center rounded-[9px] border border-border bg-white px-4 text-[16px] font-medium text-ink">
                {selected.bloodGroup}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              to={`/requests/${selected.id}`}
              className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-brand px-6 text-[15px] font-semibold text-white transition-colors hover:bg-brand-hover active:bg-brand-active sm:w-[178px]"
            >
              View request
            </Link>
            <Link
              to="/requests"
              className="flex h-[52px] w-full items-center justify-center rounded-[10px] border border-border bg-white px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-surface sm:w-[178px]"
            >
              List view
            </Link>
          </div>
        </div>

        {/* Right map */}
        <div className="lg:col-span-7">
          <RequestMapCard
            activeRequestId={selected.id}
            onPinClick={(pin) => setSelectedId(pin.requestId)}
          />
        </div>
      </div>
    </PublicPageShell>
  )
}
